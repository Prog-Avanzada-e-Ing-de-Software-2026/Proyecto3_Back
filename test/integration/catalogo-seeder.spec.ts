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

describe('seed de planes', () => {
  const connection = () => orm.em.getConnection();
  const loadFixtures = async () => {
    await seed('catalogo');
    await seed('personas');
  };

  it('[RN-01] [RN-02] [RN-03] [RN-04] [RN-05] [RN-06] [RN-07] [RN-11] crea dos grafos completos y no modifica el resultado al repetir', async () => {
    await loadFixtures();
    const subidas = upload.mock.calls.length;
    await Promise.all([seed('planes'), seed('planes')]);
    const snapshotPlanes = async () => {
      const graph: Record<string, unknown[]> = {};
      for (const table of [
        'plan',
        'dia_del_plan',
        'ejercicio_planificado',
        'prescripcion_semanal',
        'plan_movilidad',
        'plan_core',
        'dia_del_plan_ejercicio',
      ]) {
        graph[table] = await connection().execute(
          `select * from "${table}" t order by to_jsonb(t)::text`,
        );
      }
      return graph;
    };
    const inicial = await snapshotPlanes();
    expect(inicial.plan).toHaveLength(2);
    expect(inicial.dia_del_plan).toHaveLength(4);
    expect(inicial.plan_movilidad).toHaveLength(2);
    expect(inicial.plan_core).toHaveLength(2);
    expect(inicial.dia_del_plan_ejercicio).toHaveLength(8);
    expect(inicial.prescripcion_semanal).toHaveLength(8);
    expect(
      await connection().execute(
        'select p.numero_plan, p.fecha_hasta - p.fecha_desde as duracion, (p.profesor_id = a.profesor_asignado_id and p.created_by_id = f.usuario_id) as autor_valido from plan p join alumno a on a.id=p.alumno_id join profesor f on f.id=p.profesor_id order by p.alumno_id',
      ),
    ).toEqual(
      Array.from({ length: 2 }, () => ({
        numero_plan: 1,
        duracion: 27,
        autor_valido: true,
      })),
    );
    await seed('planes');
    expect(await snapshotPlanes()).toEqual(inicial);
    expect(upload).toHaveBeenCalledTimes(subidas);
  });

  it('[RN-10] informa una dependencia faltante antes de escribir', async () => {
    await seed('catalogo');
    await expect(seed('planes')).rejects.toThrow(/Falta un alumno activo/);
    expect(await connection().execute('select id from plan')).toEqual([]);
  });

  it('[RN-09] rechaza un solapamiento distinto y conserva los planes existentes', async () => {
    await loadFixtures();
    await seed('planes');
    await connection().execute(
      'update plan set fecha_hasta = fecha_hasta + 1 where id = (select min(id) from plan)',
    );
    const antes = await connection().execute('select * from plan order by id');
    await expect(seed('planes')).rejects.toThrow(/solap/i);
    expect(
      await connection().execute('select * from plan order by id'),
    ).toEqual(antes);
  });

  it('[RN-07] revierte ambos planes sin dejar registros dependientes', async () => {
    await loadFixtures();
    const [autor] = await connection().execute<{ usuario_id: number }[]>(
      'select usuario_id from profesor where numero_documento = ?',
      ['99000002'],
    );
    await connection().execute(
      `alter table prescripcion_semanal add constraint seed_plan_prueba check (nro_semana < 4 or created_by_id <> ${autor.usuario_id})`,
    );
    try {
      await expect(seed('planes')).rejects.toThrow(/seed_plan_prueba/);
      for (const tabla of [
        'plan',
        'dia_del_plan',
        'prescripcion_semanal',
        'ejercicio_planificado',
      ]) {
        expect(await connection().execute(`select id from "${tabla}"`)).toEqual(
          [],
        );
      }
    } finally {
      await connection().execute(
        'alter table prescripcion_semanal drop constraint seed_plan_prueba',
      );
    }
    await seed('planes');
    expect(await connection().execute('select id from plan')).toHaveLength(2);
  });
});

describe('seed de seguimiento', () => {
  it('reconoce el lote completo al repetir y conserva las identidades e historiales', async () => {
    await seed('catalogo');
    await Promise.all([seed('seguimiento'), seed('seguimiento')]);
    const rows = await orm.em
      .getConnection()
      .execute(
        'select a.nombre, count(e.id)::int as cantidad from alumno a left join entrenamiento e on e.alumno_id=a.id group by a.nombre order by a.nombre',
      );
    expect(rows).toEqual([
      { nombre: 'Ale', cantidad: 2 },
      { nombre: 'Alex', cantidad: 50 },
      { nombre: 'Bruno', cantidad: 2 },
      { nombre: 'Lucas', cantidad: 0 },
      { nombre: 'Pedro', cantidad: 2 },
    ]);
  });
  it('revierte las identidades nuevas si falta una referencia del catálogo', async () => {
    await expect(seed('seguimiento')).rejects.toThrow();
    expect(
      await orm.em.getConnection().execute('select id from profesor'),
    ).toEqual([]);
    expect(
      await orm.em.getConnection().execute('select email from usuario'),
    ).toEqual([{ email }]);
  });
  it('detecta una colisión con una cuenta preexistente sin adoptar su identidad', async () => {
    await seed('catalogo');
    const db = orm.em.getConnection();
    await db.execute(
      "insert into usuario(email,password_hash,rol_id,created_at) select 'alex@seguimiento.example.test',password_hash,rol_id,created_at from usuario where email=?",
      [email],
    );
    await expect(seed('seguimiento')).rejects.toThrow(/Conflicto/);
    expect(await db.execute('select id from alumno')).toEqual([]);
    expect(await db.execute('select id from entrenamiento')).toEqual([]);
  });
});
