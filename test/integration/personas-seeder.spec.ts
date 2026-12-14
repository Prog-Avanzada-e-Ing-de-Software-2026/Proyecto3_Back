import { DeactivateProfesorUseCase } from '../../src/modules/profesores/application/use-cases/deactivate-profesor.use-case.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ProfesoresModule } from '../../src/modules/profesores/profesores.module.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { deferred } from '../support/deferred.js';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { MikroORM, RequestContext } from '@mikro-orm/postgresql';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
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
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { PASSWORD_HASHER } from '../../src/modules/auth/auth.repository-tokens.js';
import type { IPasswordHasher } from '../../src/modules/auth/domain/interfaces/password-hasher.interface.js';
import { runSeed } from '../../src/seeder/registry.js';
import { PROFESORES, ALUMNOS } from '../../src/seeder/data/personas.js';
import {
  configuracionOrm,
  POSTGRES_IMAGE,
  vaciarTablas,
} from '../support/postgres.js';

let container: StartedPostgreSqlContainer;
let app: TestingModule;
let orm: MikroORM;
let hasher: IPasswordHasher;
const adminEmail = 'admin-personas@example.test';

function seed(nombre: string) {
  return RequestContext.create(orm.em, () => runSeed(nombre, app));
}

async function snapshot() {
  const datos: Record<string, unknown[]> = {};
  for (const tabla of [
    'usuario',
    'profesor',
    'alumno',
    'rol',
    'permiso',
    'rol_permiso',
  ]) {
    datos[tabla] = await orm.em
      .getConnection()
      .execute(`select * from "${tabla}" order by 1`);
  }
  return datos;
}

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  app = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(container, { allowGlobalContext: false }),
      ),
      AuthModule,
      ProfesoresModule,
    ],
  }).compile();
  orm = app.get(MikroORM);
  hasher = app.get<IPasswordHasher>(PASSWORD_HASHER);
  await orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(orm);
  vi.stubEnv('ADMIN_INICIAL_EMAIL', adminEmail);
  vi.stubEnv('ADMIN_INICIAL_PASSWORD', 'test-personas-password');
  await seed('catalogo-identidad');
  await seed('usuario-inicial');
});
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await app?.close();
  await container?.stop();
});

describe('seeds de profesores y alumnos', () => {
  it('[RN-32] crea 13 pares auditados con roles correctos sin S3 y sin modificar identidad existente', async () => {
    const antes = await snapshot();
    await seed('personas');
    const datos = await snapshot();
    expect(datos.usuario).toHaveLength(14);
    expect(datos.profesor).toHaveLength(3);
    expect(datos.alumno).toHaveLength(10);
    expect(datos.rol).toEqual(antes.rol);
    expect(datos.permiso).toEqual(antes.permiso);
    expect(datos.rol_permiso).toEqual(antes.rol_permiso);
    expect(datos.usuario).toContainEqual(antes.usuario![0]);
    const [actor] = await orm.em
      .getConnection()
      .execute<{ id: number }[]>('select id from usuario where email=?', [
        adminEmail,
      ]);
    for (const tabla of ['profesor', 'alumno']) {
      const filas = await orm.em.getConnection().execute<
        {
          nombre: string;
          numero_documento: string;
          activo: boolean;
          usuario_id: number;
          email: string;
          password_hash: string;
          rol: string;
          fecha_ingreso: Date;
        }[]
      >(`select p.*, u.email, u.password_hash, r.nombre as rol from "${tabla}" p
        join usuario u on u.id=p.usuario_id join rol r on r.id=u.rol_id order by p.id`);
      const seleccion = tabla === 'profesor' ? PROFESORES : ALUMNOS;
      expect(
        filas.map((p) => [p.numero_documento, p.email, p.rol, p.activo]),
      ).toEqual(
        seleccion.map((p) => [
          p.numeroDocumento,
          p.email,
          tabla === 'profesor' ? 'Profesor' : 'Alumno',
          true,
        ]),
      );
      for (const fila of filas) {
        const [usuario] = await orm.em
          .getConnection()
          .execute<Record<string, unknown>[]>(
            'select * from usuario where id=?',
            [fila.usuario_id],
          );
        for (const entidad of [fila, usuario]) {
          expect(entidad).toMatchObject({
            created_by_id: actor!.id,
            updated_at: null,
            updated_by_id: null,
            deleted_at: null,
            deleted_by_id: null,
          });
          expect(
            new Date((entidad as { created_at: string }).created_at).getTime(),
          ).not.toBeNaN();
        }
        expect((usuario as { created_at: Date }).created_at).toEqual(
          (fila as unknown as { created_at: Date }).created_at,
        );
      }
    }
  });

  it('[RN-33] guarda hashes reales que verifican contra el DNI, no credenciales en claro', async () => {
    await seed('personas');
    for (const persona of [...PROFESORES, ...ALUMNOS]) {
      const [usuario] = await orm.em
        .getConnection()
        .execute<{ password_hash: string }[]>(
          'select password_hash from usuario where email=?',
          [persona.email],
        );
      expect(usuario!.password_hash).not.toBe(persona.numeroDocumento);
      expect(
        await hasher.verify(usuario!.password_hash, persona.numeroDocumento),
      ).toBe(true);
    }
  });

  it('[RN-26] carga profesores independientemente y asigna cada alumno al previsto', async () => {
    await seed('profesores');
    expect((await snapshot()).alumno).toEqual([]);
    await seed('alumnos');
    const filas = await orm.em
      .getConnection()
      .execute<{ alumno: string; profesor: string }[]>(
        'select a.numero_documento as alumno, p.numero_documento as profesor from alumno a join profesor p on p.id=a.profesor_asignado_id order by a.id',
      );
    expect(filas).toEqual(
      ALUMNOS.map((a) => ({
        alumno: a.numeroDocumento,
        profesor: a.profesorDocumento,
      })),
    );
  });

  it('[seeder] conserva datos editados, asignaciones y credenciales al repetir', async () => {
    await seed('personas');
    const nuevoHash = await hasher.hash('otra-credencial-personas');
    await orm.em
      .getConnection()
      .execute('update usuario set password_hash=? where email=?', [
        nuevoHash,
        ALUMNOS[0]!.email,
      ]);
    await orm.em
      .getConnection()
      .execute(
        "update alumno set nombre='Nombre editado', observaciones='Edición posterior', profesor_asignado_id=null, updated_at=now(), updated_by_id=1",
      );
    await orm.em
      .getConnection()
      .execute(
        "update profesor set nombre='Profesor editado', updated_at=now(), updated_by_id=1",
      );
    const antes = await snapshot();
    await seed('personas');
    expect(await snapshot()).toEqual(antes);
  });

  it.each(['', 'nadie@example.test'])(
    '[seeder] rechaza administrador ausente %j sin escrituras',
    async (email) => {
      vi.stubEnv('ADMIN_INICIAL_EMAIL', email);
      const antes = await snapshot();
      await expect(seed('personas')).rejects.toThrow(/administrador/i);
      expect(await snapshot()).toEqual(antes);
    },
  );

  it.each(['usuario-baja', 'rol-baja', 'no-administrador'])(
    '[seeder] rechaza actor inválido %s',
    async (caso) => {
      if (caso === 'usuario-baja')
        await orm.em
          .getConnection()
          .execute('update usuario set deleted_at=now(), deleted_by_id=id');
      if (caso === 'rol-baja')
        await orm.em
          .getConnection()
          .execute(
            "update rol set deleted_at=now(), deleted_by_id=1 where nombre='Administrador'",
          );
      if (caso === 'no-administrador')
        await orm.em
          .getConnection()
          .execute(
            "update usuario set rol_id=(select id from rol where nombre='Alumno')",
          );
      const antes = await snapshot();
      await expect(seed('personas')).rejects.toThrow(/administrador/i);
      expect(await snapshot()).toEqual(antes);
    },
  );

  it.each([
    ['profesores', 'Profesor'],
    ['alumnos', 'Alumno'],
  ])('[seeder] rechaza rol dado de baja en %s', async (comando, rol) => {
    await orm.em
      .getConnection()
      .execute(
        'update rol set deleted_at=now(), deleted_by_id=1 where nombre=?',
        [rol],
      );
    const antes = await snapshot();
    await expect(seed(comando)).rejects.toThrow(/rol/i);
    expect(await snapshot()).toEqual(antes);
  });

  it.each(['Profesor', 'Alumno'])(
    '[seeder] rechaza rol ausente %s antes de iniciar personas',
    async (nombre) => {
      const connection = orm.em.getConnection();
      await connection.execute(
        'delete from rol_permiso where rol_id=(select id from rol where nombre=?)',
        [nombre],
      );
      await connection.execute('delete from rol where nombre=?', [nombre]);
      const antes = await snapshot();
      await expect(seed('personas')).rejects.toThrow(/rol/i);
      expect(await snapshot()).toEqual(antes);
    },
  );

  it('[seeder] valida ambos roles antes de iniciar la carga compuesta', async () => {
    await orm.em
      .getConnection()
      .execute(
        "update rol set deleted_at=now(), deleted_by_id=1 where nombre='Alumno'",
      );
    const antes = await snapshot();
    await expect(seed('personas')).rejects.toThrow(/rol/i);
    expect(await snapshot()).toEqual(antes);
  });

  it.each(['ausente', 'baja'])(
    '[RN-26] rechaza profesor %s antes de crear alumnos o usuarios',
    async (estado) => {
      if (estado === 'baja') {
        await seed('profesores');
        await orm.em
          .getConnection()
          .execute(
            'update profesor set activo=false, deleted_at=now(), deleted_by_id=1 where id=1',
          );
      }
      const antes = await snapshot();
      await expect(seed('alumnos')).rejects.toThrow(/profesor/i);
      expect(await snapshot()).toEqual(antes);
    },
  );

  it('[RN-26] no crea un alumno ni su cuenta si el profesor se da de baja antes de guardar el par', async () => {
    await seed('profesores');
    const datos = ALUMNOS[0]!;
    const lector = orm.em.fork();
    const profesor = await lector.findOneOrFail(Profesor, {
      numeroDocumento: datos.profesorDocumento,
    });
    const actor = await lector.findOneOrFail(Usuario, { email: adminEmail });
    const antesDeGuardar = deferred();
    const continuar = deferred();
    const hash = hasher.hash.bind(hasher);
    const hashing = vi
      .spyOn(hasher, 'hash')
      .mockImplementationOnce(async (credencial) => {
        antesDeGuardar.resolve();
        await continuar.promise;
        return hash(credencial);
      });
    const carga = seed('alumnos').then(
      () => null,
      (error: unknown) => error,
    );

    try {
      await Promise.race([
        antesDeGuardar.promise,
        carga.then(() => {
          throw new Error('La carga no llegó a preparar el primer alumno.');
        }),
      ]);
      await RequestContext.create(orm.em, () =>
        app.get(DeactivateProfesorUseCase).execute(profesor.id, actor.id),
      );
      const antes = await snapshot();
      continuar.resolve();
      expect(await carga).toMatchObject({
        message: expect.stringMatching(/profesor activo/i),
      });
      expect(await snapshot()).toEqual(antes);
    } finally {
      continuar.resolve();
      await carga;
      hashing.mockRestore();
    }
  });

  it.each([
    'email',
    'documento',
    'rol',
    'usuario-baja',
    'perfil-baja',
    'otro-perfil',
  ])(
    '[RN-25] rechaza conflicto de %s sin modificar pares existentes',
    async (caso) => {
      await seed('personas');
      const profesor = PROFESORES[0]!;
      if (caso === 'email')
        await orm.em
          .getConnection()
          .execute('update usuario set email=? where email=?', [
            'otro@example.test',
            profesor.email,
          ]);
      if (caso === 'documento')
        await orm.em
          .getConnection()
          .execute(
            'update profesor set numero_documento=? where numero_documento=?',
            ['99888888', profesor.numeroDocumento],
          );
      if (caso === 'rol')
        await orm.em
          .getConnection()
          .execute(
            "update usuario set rol_id=(select id from rol where nombre='Alumno') where email=?",
            [profesor.email],
          );
      if (caso === 'usuario-baja')
        await orm.em
          .getConnection()
          .execute(
            'update usuario set deleted_at=now(), deleted_by_id=1 where email=?',
            [profesor.email],
          );
      if (caso === 'perfil-baja')
        await orm.em
          .getConnection()
          .execute(
            'update profesor set activo=false, deleted_at=now(), deleted_by_id=1 where numero_documento=?',
            [profesor.numeroDocumento],
          );
      if (caso === 'otro-perfil')
        await orm.em
          .getConnection()
          .execute(
            'update alumno set usuario_id=(select id from usuario where email=?) where id=1',
            [profesor.email],
          );
      const antes = await snapshot();
      await expect(seed('profesores')).rejects.toThrow(/conflicto/i);
      expect(await snapshot()).toEqual(antes);
    },
  );

  it('[RN-32] rechaza una cuenta aislada sin apropiarse de ella', async () => {
    await orm.em
      .getConnection()
      .execute(
        "insert into usuario (email,password_hash,rol_id,created_at,created_by_id) select ?,password_hash,(select id from rol where nombre='Profesor'),now(),id from usuario where email=?",
        [PROFESORES[0]!.email, adminEmail],
      );
    const antes = await snapshot();
    await expect(seed('profesores')).rejects.toThrow(/conflicto/i);
    expect(await snapshot()).toEqual(antes);
  });

  it('[RN-25] no impone documento único entre Alumno y Profesor', async () => {
    await seed('personas');
    await orm.em
      .getConnection()
      .execute('update alumno set numero_documento=? where id=1', [
        PROFESORES[0]!.numeroDocumento,
      ]);
    const antes = await snapshot();
    await seed('profesores');
    expect(await snapshot()).toEqual(antes);
  });

  it.each([
    ['profesores', 'profesor', PROFESORES],
    ['alumnos', 'alumno', ALUMNOS],
  ] as const)(
    '[RN-32] revierte usuario y perfil tras fallo real de PostgreSQL en %s y permite reintentar',
    async (comando, tabla, seleccion) => {
      if (comando === 'alumnos') await seed('profesores');
      await orm.em
        .getConnection()
        .execute(
          `alter table "${tabla}" add constraint seed_prueba_fallo check (numero_documento <> '${seleccion[1]!.numeroDocumento}')`,
        );
      try {
        await expect(seed(comando)).rejects.toThrow();
        const usuarios = await orm.em
          .getConnection()
          .execute<{ email: string }[]>(
            'select email from usuario order by id',
          );
        expect(usuarios.map((u) => u.email)).toContain(seleccion[0]!.email);
        expect(usuarios.map((u) => u.email)).not.toContain(seleccion[1]!.email);
        expect((await snapshot())[tabla]).toHaveLength(1);
      } finally {
        await orm.em
          .getConnection()
          .execute(`alter table "${tabla}" drop constraint seed_prueba_fallo`);
      }
      await seed(comando);
      expect((await snapshot())[tabla]).toHaveLength(seleccion.length);
    },
  );
});
