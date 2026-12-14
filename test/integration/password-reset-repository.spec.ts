import { deferred } from '../support/deferred.js';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { LockMode } from '@mikro-orm/core';
import { MikroORM } from '@mikro-orm/postgresql';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { MikroOrmUsuarioRepository } from '../../src/modules/auth/infrastructure/repositories/mikro-orm-usuario.repository.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const NOW = new Date('2026-12-03T16:00:00Z');
const EXPIRES = new Date('2026-12-03T16:20:00Z');
const OLD_HASH = 'hash-anterior';
const TOKEN_HASH = 'hash-token-pendiente';

let entorno: EntornoPostgres;

function repositorio(): MikroOrmUsuarioRepository {
  return new MikroOrmUsuarioRepository(
    entorno.orm.em.fork().getRepository(Usuario),
  );
}

async function sembrarUsuario(
  email = 'profesor@gym.com',
  rol?: Rol,
): Promise<Usuario> {
  const em = entorno.orm.em.fork();
  const rolUsuario = rol ?? Rol.crear({ nombre: 'Profesor' });
  if (rol === undefined) {
    rolUsuario.createdAt = NOW;
  }
  const usuario = Usuario.crear({
    email,
    passwordHash: OLD_HASH,
    rol: rolUsuario,
  });
  usuario.createdAt = NOW;
  em.persist(usuario);
  await em.flush();
  usuario.updatedAt = NOW;
  usuario.updatedById = usuario.id;
  await em.flush();
  return usuario;
}

function leerUsuario(id: number): Promise<Usuario> {
  return entorno.orm.em.fork().findOneOrFail(Usuario, id, { filters: false });
}

function guardarRestauracion(
  hash: string,
): (usuario: Usuario, momento: Date) => void {
  return (usuario, momento) => {
    usuario.restaurarContrasena(hash);
    usuario.updatedAt = momento;
    usuario.updatedById = usuario.id;
  };
}

function estado(usuario: Usuario) {
  const {
    passwordHash,
    tokenRestauracionHash,
    tokenRestauracionVenceEn,
    createdAt,
    createdById,
    updatedAt,
    updatedById,
    deletedAt,
    deletedById,
  } = usuario;

  return {
    passwordHash,
    tokenRestauracionHash,
    tokenRestauracionVenceEn,
    createdAt,
    createdById,
    updatedAt,
    updatedById,
    deletedAt,
    deletedById,
  };
}

describe('[HU 15] persistencia de la restauración', () => {
  let cuentaMigrada: Usuario;

  beforeAll(async () => {
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up({ to: 'Migration20261130030000' });
    const conexion = entorno.orm.em.getConnection();
    const [rol] = await conexion.execute<{ id: number }[]>(
      'insert into rol (nombre, created_at) values (?, ?) returning id',
      ['Profesor', NOW],
    );
    const [usuario] = await conexion.execute<{ id: number }[]>(
      'insert into usuario (email, password_hash, rol_id, created_at) values (?, ?, ?, ?) returning id',
      ['existente@gym.com', OLD_HASH, rol.id, NOW],
    );

    await entorno.orm.migrator.up();
    cuentaMigrada = await leerUsuario(usuario.id);
  }, 180_000);

  beforeEach(async () => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW.getTime());
    await vaciarTablas(entorno.orm);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    if (entorno !== undefined) {
      await cerrarPostgres(entorno);
    }
  });

  it('mantiene la contraseña y la auditoría de las cuentas existentes al migrar', () => {
    expect(estado(cuentaMigrada)).toEqual({
      passwordHash: OLD_HASH,
      tokenRestauracionHash: null,
      tokenRestauracionVenceEn: null,
      createdAt: NOW,
      createdById: null,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    });
  });

  it('admite varios pares nulos, prohíbe pares incompletos y rechaza un hash repetido', async () => {
    const usuario = await sembrarUsuario();
    const segundo = await sembrarUsuario('segundo@gym.com', usuario.rol);
    const conexion = entorno.orm.em.getConnection();
    await expect(
      conexion.execute(
        'update usuario set token_restauracion_hash = ? where id = ?',
        [TOKEN_HASH, usuario.id],
      ),
    ).rejects.toThrow('usuario_token_restauracion_par_check');
    await expect(
      conexion.execute(
        'update usuario set token_restauracion_vence_en = ? where id = ?',
        [EXPIRES, usuario.id],
      ),
    ).rejects.toThrow('usuario_token_restauracion_par_check');

    await repositorio().issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    await expect(
      conexion.execute(
        'update usuario set token_restauracion_hash = ?, token_restauracion_vence_en = ? where id = ?',
        [TOKEN_HASH, EXPIRES, segundo.id],
      ),
    ).rejects.toThrow('usuario_token_restauracion_hash_unique');

    expect(estado(await leerUsuario(segundo.id))).toEqual(estado(segundo));
  });

  it('reemplaza el hash y el vencimiento sin modificar la contraseña ni la auditoría', async () => {
    const usuario = await sembrarUsuario();
    const siguienteHash = 'hash-token-nuevo';
    const siguienteVencimiento = new Date('2026-12-03T16:30:00Z');
    const repo = repositorio();

    await expect(
      repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES),
    ).resolves.toBe(usuario.email);
    expect(estado(await leerUsuario(usuario.id))).toEqual({
      ...estado(usuario),
      tokenRestauracionHash: TOKEN_HASH,
      tokenRestauracionVenceEn: EXPIRES,
    });
    await expect(
      repo.issuePasswordReset(
        usuario.email,
        siguienteHash,
        siguienteVencimiento,
      ),
    ).resolves.toBe(usuario.email);

    expect(estado(await leerUsuario(usuario.id))).toEqual({
      ...estado(usuario),
      tokenRestauracionHash: siguienteHash,
      tokenRestauracionVenceEn: siguienteVencimiento,
    });
    await expect(repo.canConfirmPasswordReset(siguienteHash)).resolves.toBe(
      true,
    );
    await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(false);
    await expect(
      repo.confirmPasswordReset(
        TOKEN_HASH,
        guardarRestauracion('hash-no-autorizado'),
      ),
    ).resolves.toBe(false);
  });

  it('no emite ni confirma para un usuario o un rol dado de baja, aunque el token siga vigente', async () => {
    const usuario = await sembrarUsuario();
    const otro = await sembrarUsuario('segundo@gym.com', usuario.rol);
    const repo = repositorio();
    await expect(
      repo.issuePasswordReset('ausente@gym.com', TOKEN_HASH, EXPIRES),
    ).resolves.toBeNull();
    await repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    await repo.issuePasswordReset(otro.email, 'hash-segundo-token', EXPIRES);

    const em = entorno.orm.em.fork();
    const inhabilitado = await em.findOneOrFail(Usuario, usuario.id);
    inhabilitado.deletedAt = NOW;
    inhabilitado.deletedById = otro.id;
    await em.flush();

    const anterior = estado(await leerUsuario(usuario.id));
    await expect(
      repo.issuePasswordReset(usuario.email, 'nuevo-token', EXPIRES),
    ).resolves.toBeNull();
    await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(false);
    await expect(
      repo.confirmPasswordReset(
        TOKEN_HASH,
        guardarRestauracion('hash-no-autorizado'),
      ),
    ).resolves.toBe(false);
    expect(estado(await leerUsuario(usuario.id))).toEqual(anterior);

    const rol = await em.findOneOrFail(Rol, otro.rol.id);
    rol.deletedAt = NOW;
    rol.deletedById = otro.id;
    await em.flush();

    const otroAnterior = estado(await leerUsuario(otro.id));
    await expect(
      repo.issuePasswordReset(otro.email, 'nuevo-token', EXPIRES),
    ).resolves.toBeNull();
    await expect(
      repo.canConfirmPasswordReset('hash-segundo-token'),
    ).resolves.toBe(false);
    await expect(
      repo.confirmPasswordReset(
        'hash-segundo-token',
        guardarRestauracion('hash-no-autorizado'),
      ),
    ).resolves.toBe(false);
    expect(estado(await leerUsuario(otro.id))).toEqual(otroAnterior);
  });

  it('rechaza un token desde el instante exacto del vencimiento sin modificar la cuenta', async () => {
    const usuario = await sembrarUsuario();
    const repo = repositorio();
    await repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    const anterior = estado(await leerUsuario(usuario.id));

    vi.spyOn(Date, 'now').mockReturnValue(EXPIRES.getTime() - 1);
    await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(true);
    vi.spyOn(Date, 'now').mockReturnValue(EXPIRES.getTime());
    await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(false);
    await expect(
      repo.confirmPasswordReset(
        TOKEN_HASH,
        guardarRestauracion('hash-no-autorizado'),
      ),
    ).resolves.toBe(false);
    expect(estado(await leerUsuario(usuario.id))).toEqual(anterior);
  });

  it('rechaza un token que vence mientras la confirmación espera el bloqueo de rol', async () => {
    const usuario = await sembrarUsuario();
    const repo = repositorio();
    await repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    const anterior = estado(await leerUsuario(usuario.id));
    const rolBloqueado = deferred();
    const liberarRol = deferred();
    const bloqueo = entorno.orm.em.fork().transactional(async (em) => {
      await em.findOneOrFail(Rol, usuario.rolId, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      rolBloqueado.resolve();
      await liberarRol.promise;
    });
    const confirmacion = rolBloqueado.promise.then(() =>
      repo.confirmPasswordReset(
        TOKEN_HASH,
        guardarRestauracion('hash-no-autorizado'),
      ),
    );

    try {
      await vi.waitFor(async () => {
        const [resultado] = await entorno.orm.em
          .getConnection()
          .execute<{ esperando: boolean }[]>(
            "select exists (select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock') as esperando",
          );
        expect(resultado.esperando).toBe(true);
      });
      vi.spyOn(Date, 'now').mockReturnValue(EXPIRES.getTime());
    } finally {
      liberarRol.resolve();
      await bloqueo;
    }

    await expect(confirmacion).resolves.toBe(false);
    expect(estado(await leerUsuario(usuario.id))).toEqual(anterior);
  });

  it('solo permite que una confirmación concurrente cambie la contraseña, consuma el token y audite', async () => {
    const usuario = await sembrarUsuario();
    await repositorio().issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    const candidatos = ['primer-hash', 'segundo-hash'];
    const callbacks = candidatos.map((hash) =>
      vi.fn(guardarRestauracion(hash)),
    );
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-03T16:10:00Z'));

    const resultados = await Promise.all(
      callbacks.map((callback) =>
        repositorio().confirmPasswordReset(TOKEN_HASH, callback),
      ),
    );

    expect(resultados.filter(Boolean)).toHaveLength(1);
    const ganador = resultados.indexOf(true);
    expect(callbacks[ganador]).toHaveBeenCalledTimes(1);
    expect(callbacks[1 - ganador]).not.toHaveBeenCalled();
    expect(estado(await leerUsuario(usuario.id))).toEqual({
      ...estado(usuario),
      passwordHash: candidatos[ganador],
      tokenRestauracionHash: null,
      tokenRestauracionVenceEn: null,
      updatedAt: new Date('2026-12-03T16:10:00Z'),
      updatedById: usuario.id,
    });
    await expect(
      repositorio().canConfirmPasswordReset(TOKEN_HASH),
    ).resolves.toBe(false);
  });

  it('revierte contraseña, consumo y auditoría juntos cuando PostgreSQL rechaza la escritura', async () => {
    const usuario = await sembrarUsuario();
    const repo = repositorio();
    await repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES);
    const anterior = estado(await leerUsuario(usuario.id));
    const conexion = entorno.orm.em.getConnection();
    await conexion.execute(
      "alter table usuario add constraint test_rechazar_password check (password_hash <> 'hash-rechazado')",
    );
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-03T16:10:00Z'));

    try {
      await expect(
        repo.confirmPasswordReset(
          TOKEN_HASH,
          guardarRestauracion('hash-rechazado'),
        ),
      ).rejects.toThrow('No se pudo persistir la restauración de contraseña.');
      expect(estado(await leerUsuario(usuario.id))).toEqual(anterior);
      await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(
        true,
      );
    } finally {
      await conexion.execute(
        'alter table usuario drop constraint test_rechazar_password',
      );
    }
  });

  it('omite los hashes de los logs de MikroORM incluso con la depuración activa', async () => {
    const usuario = await sembrarUsuario();
    const logs: string[] = [];
    const orm = await MikroORM.init(
      configuracionOrm(entorno.container, {
        logger: (mensaje) => logs.push(mensaje),
      }),
    );

    try {
      const em = orm.em.fork();
      const repo = new MikroOrmUsuarioRepository(em.getRepository(Usuario));
      const nuevoHash = 'hash-que-no-debe-registrarse';
      await em.execute('select 123456');
      await expect(
        repo.issuePasswordReset(usuario.email, TOKEN_HASH, EXPIRES),
      ).resolves.toBe(usuario.email);
      await expect(repo.canConfirmPasswordReset(TOKEN_HASH)).resolves.toBe(
        true,
      );
      await expect(
        repo.confirmPasswordReset(TOKEN_HASH, guardarRestauracion(nuevoHash)),
      ).resolves.toBe(true);

      expect(logs.join('\n')).toContain('123456');
      expect(logs.join('\n')).not.toContain(TOKEN_HASH);
      expect(logs.join('\n')).not.toContain(nuevoHash);
    } finally {
      await orm.close(true);
    }
  });
});
