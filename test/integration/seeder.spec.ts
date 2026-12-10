import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { MikroORM, RequestContext } from '@mikro-orm/postgresql';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { CreateRolUseCase } from '../../src/modules/auth/application/use-cases/create-rol.use-case.js';
import { CreatePermisoUseCase } from '../../src/modules/auth/application/use-cases/create-permiso.use-case.js';
import {
  NOMBRES_ROL,
  NOMBRES_PERMISO,
} from '../../src/modules/auth/domain/catalogos.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { runCatalogoIdentidad } from '../../src/seeder/catalogo-identidad.seed.js';
import { runUsuarioInicial } from '../../src/seeder/usuario-inicial.seed.js';
import {
  configuracionOrm,
  POSTGRES_IMAGE,
  vaciarTablas,
} from '../support/postgres.js';

const PERMISO_NOMINA = 'alumno:consultar-nomina';

const PERMISOS_ADICIONALES = [
  PERMISO_NOMINA,
  'plan:consultar',
  'entrenamiento:crear',
  'entrenamiento:consultar',
];

let container: StartedPostgreSqlContainer;
let modulo: TestingModule;
let orm: MikroORM;

async function contar(tabla: string): Promise<number> {
  const [fila] = await orm.em
    .getConnection()
    .execute<{ total: string }[]>(
      `select count(*)::text as total from "${tabla}";`,
    );

  return Number(fila.total);
}

async function permisosDeRol(nombre: string): Promise<string[]> {
  const filas = await orm.em.getConnection().execute<{ nombre: string }[]>(
    `select p."nombre" from "rol_permiso" rp
       join "rol" r on r."id" = rp."rol_id"
       join "permiso" p on p."id" = rp."permiso_id"
      where r."nombre" = ? order by p."nombre";`,
    [nombre],
  );

  return filas.map((fila) => fila.nombre);
}

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(container, { allowGlobalContext: false }),
      ),
      AuthModule,
    ],
  }).compile();
  orm = modulo.get(MikroORM);
  await orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(orm);
});

/** Igual que el entrypoint: el seed corre dentro de un RequestContext. */
function correrSeed(): Promise<void> {
  return RequestContext.create(orm.em, () => runCatalogoIdentidad(modulo));
}

function correrSeedAdmin(): Promise<void> {
  return RequestContext.create(orm.em, () => runUsuarioInicial(modulo));
}

async function conVariables<T>(
  variables: Record<string, string>,
  correr: () => Promise<T>,
) {
  const previos = Object.fromEntries(
    Object.keys(variables).map((nombre) => [nombre, process.env[nombre]]),
  );
  Object.assign(process.env, variables);

  try {
    return await correr();
  } finally {
    for (const [nombre, valor] of Object.entries(previos)) {
      if (valor === undefined) {
        delete process.env[nombre];
      } else {
        process.env[nombre] = valor;
      }
    }
  }
}

const ADMIN = { email: 'admin@gym.com', password: 'unaClaveSegura' };

afterAll(async () => {
  await modulo.close();
  await container.stop();
});

describe('seed catalogo-identidad', () => {
  it('[identidad-usuario] carga el catálogo y asigna los permisos iniciales', async () => {
    await correrSeed();

    expect(await contar('rol')).toBe(3);
    expect(await contar('permiso')).toBe(45);
    const nombres = await orm.em
      .getConnection()
      .execute<{ nombre: string; descripcion: string }[]>(
        'select nombre, descripcion from permiso order by nombre;',
      );
    expect(nombres.map((fila) => fila.nombre)).toEqual(
      Object.values(NOMBRES_PERMISO).sort(),
    );
    expect(nombres.map((fila) => fila.nombre)).toEqual(
      expect.arrayContaining(PERMISOS_ADICIONALES),
    );
    expect(nombres).toContainEqual({
      nombre: PERMISO_NOMINA,
      descripcion: 'Consultar la nómina general de alumnos.',
    });
    expect(nombres.every((fila) => fila.descripcion.trim().length > 0)).toBe(
      true,
    );
    expect(await contar('rol_permiso')).toBe(20);

    expect(await permisosDeRol(NOMBRES_ROL.ADMINISTRADOR)).toEqual([
      NOMBRES_PERMISO.ALUMNO_ASIGNAR,
      PERMISO_NOMINA,
      NOMBRES_PERMISO.ALUMNO_CREAR,
      NOMBRES_PERMISO.ALUMNO_EDITAR,
      NOMBRES_PERMISO.ALUMNO_REACTIVAR,
      NOMBRES_PERMISO.PERMISO_CONSULTAR,
      NOMBRES_PERMISO.PERMISO_CREAR,
      NOMBRES_PERMISO.PERMISO_EDITAR,
      NOMBRES_PERMISO.PROFESOR_CONSULTAR,
      NOMBRES_PERMISO.PROFESOR_REACTIVAR,
      NOMBRES_PERMISO.ROL_CONSULTAR,
      NOMBRES_PERMISO.ROL_CREAR,
      NOMBRES_PERMISO.ROL_EDITAR,
      NOMBRES_PERMISO.ROL_PERMISOS,
    ]);
    expect(await permisosDeRol(NOMBRES_ROL.PROFESOR)).toEqual([
      NOMBRES_PERMISO.ALUMNO_CONSULTAR,
      NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
      NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR,
      NOMBRES_PERMISO.PLAN_CONSULTAR,
      NOMBRES_PERMISO.PLAN_CREAR,
    ]);
    expect(await permisosDeRol(NOMBRES_ROL.ALUMNO)).toEqual([
      NOMBRES_PERMISO.PLAN_CONSULTAR,
    ]);
  });

  it('[seeder] una segunda ejecución no agrega ni modifica filas', async () => {
    await correrSeed();
    await RequestContext.create(orm.em, () =>
      modulo.get(CreateRolUseCase).execute({
        nombre: 'Operador de nómina',
        descripcion: 'Rol personalizado con una concesión explícita',
        permisos: [PERMISO_NOMINA],
      }),
    );
    const antes = await orm.em
      .getConnection()
      .execute<{ id: number; nombre: string }[]>(
        'select * from "rol" order by "id";',
      );

    const permisosAntes = await orm.em
      .getConnection()
      .execute('select * from permiso order by id;');
    const asignacionesAntes = await orm.em
      .getConnection()
      .execute('select * from rol_permiso order by rol_id, permiso_id;');
    await correrSeed();
    expect(
      await orm.em
        .getConnection()
        .execute('select * from permiso order by id;'),
    ).toEqual(permisosAntes);
    expect(
      await orm.em
        .getConnection()
        .execute('select * from rol_permiso order by rol_id, permiso_id;'),
    ).toEqual(asignacionesAntes);
    const despues = await orm.em
      .getConnection()
      .execute<{ id: number; nombre: string }[]>(
        'select * from "rol" order by "id";',
      );

    expect(despues).toEqual(antes);
    expect(await permisosDeRol('Operador de nómina')).toEqual([PERMISO_NOMINA]);
    expect(await contar('rol')).toBe(4);
    expect(await contar('permiso')).toBe(45);
  });

  it('[seeder] completa permisos faltantes sin quitar los personalizados', async () => {
    await RequestContext.create(orm.em, async () => {
      const crearPermiso = modulo.get(CreatePermisoUseCase);
      await crearPermiso.execute({
        nombre: 'especial:consultar',
        descripcion: 'Permiso personalizado',
      });
      for (const nombre of Object.values(NOMBRES_PERMISO).filter(
        (nombre) => !PERMISOS_ADICIONALES.includes(nombre),
      )) {
        await crearPermiso.execute({
          nombre,
          descripcion: 'Descripción personalizada',
        });
      }
      const crearRol = modulo.get(CreateRolUseCase);
      for (const nombre of [...Object.values(NOMBRES_ROL), 'Personalizado']) {
        await crearRol.execute({
          nombre,
          descripcion: 'Rol personalizado',
          permisos: ['especial:consultar'],
        });
      }
    });
    const rolesAntes = await orm.em
      .getConnection()
      .execute<{ id: number; nombre: string; descripcion: string }[]>(
        'select id, nombre, descripcion from rol order by id;',
      );
    const permisosAntes = await orm.em
      .getConnection()
      .execute('select * from permiso order by id;');
    await correrSeed();
    expect(await contar('permiso')).toBe(46);
    // La reconciliación no recrea roles: identidad y descripción se conservan.
    expect(
      await orm.em
        .getConnection()
        .execute('select id, nombre, descripcion from rol order by id;'),
    ).toEqual(rolesAntes);
    expect(
      await orm.em
        .getConnection()
        .execute('select * from permiso order by id limit ?;', [
          permisosAntes.length,
        ]),
    ).toEqual(permisosAntes);

    // Cada rol inicial suma sus permisos esperados sin perder el personalizado.
    expect(await permisosDeRol(NOMBRES_ROL.ADMINISTRADOR)).toEqual(
      [
        'especial:consultar',
        PERMISO_NOMINA,
        NOMBRES_PERMISO.ALUMNO_ASIGNAR,
        NOMBRES_PERMISO.ALUMNO_CREAR,
        NOMBRES_PERMISO.ALUMNO_EDITAR,
        NOMBRES_PERMISO.ALUMNO_REACTIVAR,
        NOMBRES_PERMISO.PERMISO_CONSULTAR,
        NOMBRES_PERMISO.PERMISO_CREAR,
        NOMBRES_PERMISO.PERMISO_EDITAR,
        NOMBRES_PERMISO.PROFESOR_CONSULTAR,
        NOMBRES_PERMISO.PROFESOR_REACTIVAR,
        NOMBRES_PERMISO.ROL_CONSULTAR,
        NOMBRES_PERMISO.ROL_CREAR,
        NOMBRES_PERMISO.ROL_EDITAR,
        NOMBRES_PERMISO.ROL_PERMISOS,
      ].sort(),
    );
    expect(await permisosDeRol(NOMBRES_ROL.PROFESOR)).toEqual(
      [
        'especial:consultar',
        NOMBRES_PERMISO.ALUMNO_CONSULTAR,
        NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
        NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR,
        NOMBRES_PERMISO.PLAN_CONSULTAR,
        NOMBRES_PERMISO.PLAN_CREAR,
      ].sort(),
    );
    expect(await permisosDeRol(NOMBRES_ROL.ALUMNO)).toEqual(
      ['especial:consultar', NOMBRES_PERMISO.PLAN_CONSULTAR].sort(),
    );
    expect(await permisosDeRol('Personalizado')).toEqual([
      'especial:consultar',
    ]);
  });

  it('[seeder] converge después de una ejecución interrumpida entre permisos y roles', async () => {
    const crearPermiso = modulo.get(CreatePermisoUseCase);
    await RequestContext.create(orm.em, () =>
      crearPermiso.execute({
        nombre: NOMBRES_PERMISO.ROL_CONSULTAR,
      }),
    );

    await correrSeed();

    expect(await contar('permiso')).toBe(45);
    expect(await contar('rol')).toBe(3);
    expect(await contar('rol_permiso')).toBe(20);
  });
});

describe('seed usuario-inicial', () => {
  beforeEach(async () => {
    await correrSeed();
  });

  it('[identidad-usuario] crea el administrador con su credencial hasheada', async () => {
    await conVariables(
      {
        ADMIN_INICIAL_EMAIL: ADMIN.email,
        ADMIN_INICIAL_PASSWORD: ADMIN.password,
      },
      correrSeedAdmin,
    );

    const [fila] = await orm.em
      .getConnection()
      .execute<{ email: string; password_hash: string; rol: string }[]>(
        `select u."email", u."password_hash", r."nombre" as rol
         from "usuario" u join "rol" r on r."id" = u."rol_id"
        where u."email" = ?;`,
        [ADMIN.email],
      );

    expect(fila?.rol).toBe(NOMBRES_ROL.ADMINISTRADOR);
    expect(fila?.password_hash).not.toContain(ADMIN.password);
    await expect(
      new Argon2PasswordHasher().verify(
        fila?.password_hash ?? '',
        ADMIN.password,
      ),
    ).resolves.toBe(true);
  });

  it('[identidad-usuario] una segunda ejecución no duplica ni cambia la credencial', async () => {
    await conVariables(
      {
        ADMIN_INICIAL_EMAIL: ADMIN.email,
        ADMIN_INICIAL_PASSWORD: ADMIN.password,
      },
      correrSeedAdmin,
    );
    const [antes] = await orm.em
      .getConnection()
      .execute<{ password_hash: string }[]>(
        'select "password_hash" from "usuario" where "email" = ?;',
        [ADMIN.email],
      );

    await conVariables(
      {
        ADMIN_INICIAL_EMAIL: ADMIN.email,
        ADMIN_INICIAL_PASSWORD: 'otraClaveDistinta',
      },
      correrSeedAdmin,
    );

    const [despues] = await orm.em
      .getConnection()
      .execute<{ password_hash: string }[]>(
        'select "password_hash" from "usuario" where "email" = ?;',
        [ADMIN.email],
      );

    expect(await contar('usuario')).toBe(1);
    expect(despues?.password_hash).toBe(antes?.password_hash);
  });

  it('[identidad-usuario] falla sin el rol en el catálogo y no persiste', async () => {
    await vaciarTablas(orm);

    await expect(
      conVariables(
        {
          ADMIN_INICIAL_EMAIL: ADMIN.email,
          ADMIN_INICIAL_PASSWORD: ADMIN.password,
        },
        correrSeedAdmin,
      ),
    ).rejects.toMatchObject({ codigo: 'ROL_NO_ENCONTRADO' });

    expect(await contar('usuario')).toBe(0);
  });
});
