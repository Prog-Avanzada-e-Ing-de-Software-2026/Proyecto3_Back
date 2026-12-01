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
import { readFile } from 'node:fs/promises';
import { OBJECT_STORAGE } from '../../src/common/application/storage/object-storage.interface.js';
import type { IObjectStorage } from '../../src/common/application/storage/object-storage.interface.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { runSeed } from '../../src/seeder/registry.js';
import {
  CATEGORIAS,
  MATERIALES,
  UNIDADES,
  OBJETIVOS_PLAN,
  EJERCICIOS,
} from '../../src/seeder/data/catalogo.js';
import {
  configuracionOrm,
  POSTGRES_IMAGE,
  vaciarTablas,
} from '../support/postgres.js';

let container: StartedPostgreSqlContainer;
let app: TestingModule;
let orm: MikroORM;
const upload = vi.fn<IObjectStorage['upload']>();
const deleteObject = vi.fn<IObjectStorage['delete']>();
const storage: IObjectStorage = {
  upload,
  delete: deleteObject,
  getReadUrl: vi.fn(),
};
const email = 'admin-catalogo@example.test';
const tablas = [
  'categoria_ejercicio',
  'material',
  'unidad',
  'objetivo_plan',
  'ejercicio',
];

function seed(name: string) {
  return RequestContext.create(orm.em, () => runSeed(name, app));
}

async function snapshot() {
  const result: Record<string, unknown[]> = {};
  for (const tabla of tablas) {
    result[tabla] = await orm.em
      .getConnection()
      .execute(`select * from "${tabla}" order by id`);
  }
  return result;
}

async function referencias() {
  for (const name of [
    'categorias-ejercicio',
    'materiales',
    'unidades',
    'objetivos-plan',
  ]) {
    await seed(name);
  }
}

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  app = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(container, { allowGlobalContext: false }),
      ),
      AuthModule,
    ],
    providers: [{ provide: OBJECT_STORAGE, useValue: storage }],
  }).compile();
  orm = app.get(MikroORM);
  await orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(orm);
  upload.mockReset().mockImplementation(async ({ key }) => key);
  vi.stubEnv('ADMIN_INICIAL_EMAIL', email);
  vi.stubEnv('ADMIN_INICIAL_PASSWORD', 'test-catalogo-password');
  await seed('catalogo-identidad');
  await seed('usuario-inicial');
});

afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await app?.close();
  await container?.stop();
});

describe('carga inicial de catálogo por el registro público', () => {
  it('[RN-39] carga los cinco catálogos con relaciones, fotos y los seis campos de auditoría', async () => {
    await seed('catalogo');
    const datos = await snapshot();
    expect(tablas.map((tabla) => datos[tabla]?.length)).toEqual([
      CATEGORIAS.length,
      MATERIALES.length,
      UNIDADES.length,
      OBJETIVOS_PLAN.length,
      30,
    ]);
    const [actor] = await orm.em
      .getConnection()
      .execute<{ id: number }[]>('select id from usuario where email = ?', [
        email,
      ]);
    for (const filas of Object.values(datos)) {
      for (const fila of filas) {
        expect(fila).toMatchObject({
          created_by_id: actor!.id,
          updated_at: null,
          updated_by_id: null,
          deleted_at: null,
          deleted_by_id: null,
        });
        expect(
          new Date((fila as { created_at: string }).created_at).getTime(),
        ).not.toBeNaN();
      }
    }
    const filas = await orm.em.getConnection().execute<
      {
        nombre: string;
        descripcion: string;
        foto: string;
        categoria: string;
        material: string | null;
        unidad: string;
      }[]
    >(`select e.nombre, e.descripcion, e.foto, c.nombre as categoria, m.nombre as material, u.nombre as unidad
      from ejercicio e join categoria_ejercicio c on c.id=e.categoria_id
      join unidad u on u.id=e.unidad_id left join material m on m.id=e.material_id order by e.id`);
    expect(filas).toEqual(
      EJERCICIOS.map((e) => ({
        nombre: e.nombre,
        descripcion: e.descripcion,
        foto: `ejercicios/seed/${e.origenId}.jpg`,
        categoria: e.categoria,
        material: e.material,
        unidad: e.unidad,
      })),
    );
    expect(upload).toHaveBeenCalledTimes(30);
    for (const [index, ejercicio] of EJERCICIOS.entries()) {
      expect(upload.mock.calls[index]?.[0]).toEqual({
        key: `ejercicios/seed/${ejercicio.origenId}.jpg`,
        body: await readFile(
          new URL(
            `../../src/seeder/data/images/${ejercicio.origenId}.jpg`,
            import.meta.url,
          ),
        ),
        contentType: 'image/jpeg',
      });
    }
  });

  it('[seeder] preserva ediciones y auditoría al repetir sin volver a subir fotos', async () => {
    await seed('catalogo');
    await orm.em
      .getConnection()
      .execute(
        "update ejercicio set nombre=upper(nombre), descripcion='Edición manual', updated_at=now(), updated_by_id=1",
      );
    const antes = await snapshot();
    await seed('catalogo');
    expect(await snapshot()).toEqual(antes);
    expect(upload).toHaveBeenCalledTimes(30);
  });

  it.each(['', 'nadie@example.test'])(
    '[seeder] rechaza actor ausente %j sin efectos',
    async (valor) => {
      vi.stubEnv('ADMIN_INICIAL_EMAIL', valor);
      await expect(seed('catalogo')).rejects.toThrow(/administrador/i);
      expect(
        Object.values(await snapshot()).every((filas) => filas.length === 0),
      ).toBe(true);
      expect(upload).not.toHaveBeenCalled();
    },
  );

  it.each(['usuario-baja', 'rol-baja', 'sin-rol-admin'])(
    '[seeder] rechaza un actor inválido: %s',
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
      if (caso === 'sin-rol-admin')
        await orm.em
          .getConnection()
          .execute(
            "update usuario set rol_id=(select id from rol where nombre='Alumno')",
          );
      await expect(seed('catalogo')).rejects.toThrow(/administrador/i);
      expect(
        Object.values(await snapshot()).every((filas) => filas.length === 0),
      ).toBe(true);
      expect(upload).not.toHaveBeenCalled();
    },
  );

  it('[seeder] comprueba todas las dependencias antes de subir imágenes', async () => {
    await seed('categorias-ejercicio');
    await expect(seed('ejercicios')).rejects.toThrow(/unidades|materiales/i);
    expect((await snapshot()).ejercicio).toEqual([]);
    expect(upload).not.toHaveBeenCalled();
  });

  it.each([
    'categorias-ejercicio',
    'materiales',
    'unidades',
    'objetivos-plan',
    'ejercicios',
  ])('[seeder] detecta una baja sin reactivar en %s', async (name) => {
    await seed('catalogo');
    const tabla = {
      'categorias-ejercicio': 'categoria_ejercicio',
      materiales: 'material',
      unidades: 'unidad',
      'objetivos-plan': 'objetivo_plan',
      ejercicios: 'ejercicio',
    }[name]!;
    await orm.em
      .getConnection()
      .execute(
        `update "${tabla}" set deleted_at=now(), deleted_by_id=1 where id=(select min(id) from "${tabla}")`,
      );
    const antes = await snapshot();
    await expect(seed(name)).rejects.toThrow(/baja/i);
    expect(await snapshot()).toEqual(antes);
    expect(upload).toHaveBeenCalledTimes(30);
  });

  it('[RN-39] propaga una falla de subida sin persistir el ejercicio ni borrar objetos', async () => {
    await referencias();
    upload.mockRejectedValueOnce(new Error('Falla simulada de almacenamiento'));
    await expect(seed('ejercicios')).rejects.toThrow('Falla simulada');
    expect((await snapshot()).ejercicio).toEqual([]);
    expect(deleteObject).not.toHaveBeenCalled();
    await seed('ejercicios');
    expect(upload.mock.calls[0]?.[0].key).toBe(upload.mock.calls[1]?.[0].key);
    expect((await snapshot()).ejercicio).toHaveLength(30);
  });

  it('[RN-39] reintenta con la misma clave después de un fallo real de PostgreSQL', async () => {
    await referencias();
    await orm.em
      .getConnection()
      .execute(
        'alter table ejercicio add constraint seed_prueba_fallo check (false)',
      );
    try {
      await expect(seed('ejercicios')).rejects.toThrow();
      expect((await snapshot()).ejercicio).toEqual([]);
      expect(upload).toHaveBeenCalledTimes(1);
      expect(deleteObject).not.toHaveBeenCalled();
    } finally {
      await orm.em
        .getConnection()
        .execute('alter table ejercicio drop constraint seed_prueba_fallo');
    }
    await seed('ejercicios');
    expect(upload.mock.calls[0]?.[0].key).toBe(upload.mock.calls[1]?.[0].key);
    expect((await snapshot()).ejercicio).toHaveLength(30);
  });
});
