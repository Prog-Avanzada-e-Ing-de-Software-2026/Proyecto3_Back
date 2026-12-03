import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { cerrarPostgres, iniciarPostgres } from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const previousMigration = 'Migration20261130010000';
const targetMigration = 'Migration20261130030000';
const compositeIndices = [
  'plan_alumno_fecha_desde_index',
  'plan_alumno_numero_index',
];
let entorno: EntornoPostgres;

async function seedPlan(): Promise<void> {
  const em = entorno.orm.em.fork();
  const alta = new Date('2026-01-01T10:00:00Z');
  const rol = Object.assign(Rol.crear({ nombre: 'Alumno' }), {
    createdAt: alta,
  });
  const usuarios = ['alumno', 'profesor'].map((nombre) =>
    Object.assign(
      Usuario.crear({ email: `${nombre}@gym.test`, passwordHash: 'hash', rol }),
      {
        createdAt: alta,
      },
    ),
  );
  em.persist([rol, ...usuarios]);
  await em.flush();
  const profesor = Object.assign(new Profesor(), {
    nombre: 'Profesor',
    fechaNacimiento: '1980-01-01',
    numeroDocumento: '100',
    numeroTelefono: '123',
    fechaIngreso: alta,
    usuario: usuarios[1],
    createdAt: alta,
  });
  const alumno = Object.assign(new Alumno(), {
    nombre: 'Alumno',
    fechaNacimiento: '2000-01-01',
    numeroDocumento: '200',
    numeroTelefono: '456',
    fechaIngreso: alta,
    usuario: usuarios[0],
    createdAt: alta,
    profesorAsignado: profesor,
  });
  const objetivo = Object.assign(new ObjetivoPlan(), {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  em.persist([profesor, alumno, objetivo]);
  await em.flush();
  // SQL explícito: el plan se siembra sobre un esquema anterior a `comentario`.
  const [insertado] = await em.getConnection().execute<{ id: number }[]>(
    `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
       alumno_id, profesor_id, objetivo_id, created_at, created_by_id)
     values (?, ?, 1, ?, ?, ?, ?, ?, ?) returning id`,
    [
      '2026-01-01',
      '2026-01-31',
      alta,
      alumno.id,
      profesor.id,
      objetivo.id,
      alta,
      usuarios[0].id,
    ],
  );
  expect(insertado.id).toBeGreaterThan(0);
}

async function indices() {
  return entorno.orm.em
    .getConnection()
    .execute<{ indexname: string; indexdef: string }[]>(
      `select indexname, indexdef from pg_indexes where schemaname = 'public' order by indexname`,
    );
}

async function persistedState() {
  const connection = entorno.orm.em.getConnection();
  const columns = await connection.execute<Record<string, unknown>[]>(
    `select table_name, column_name, data_type, is_nullable, column_default
     from information_schema.columns where table_schema = 'public'
     order by table_name, ordinal_position`,
  );
  const constraints = await connection.execute<Record<string, unknown>[]>(
    `select conrelid::regclass::text as relation, conname, pg_get_constraintdef(oid) as definition
     from pg_constraint where connamespace = 'public'::regnamespace order by 1, 2`,
  );
  const tables = await connection.execute<{ tablename: string }[]>(
    `select tablename from pg_tables where schemaname = 'public'
     and tablename <> 'mikro_orm_migrations' order by tablename`,
  );
  const rows: Record<string, { row: string }[]> = {};
  for (const { tablename } of tables) {
    rows[tablename] = await connection.execute<{ row: string }[]>(
      `select to_jsonb(t)::text as row from "${tablename}" t order by to_jsonb(t)::text`,
    );
  }
  return { columns, constraints, rows };
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up({ to: previousMigration });
}, 180_000);

afterAll(async () => {
  if (entorno) await cerrarPostgres(entorno);
});

describe('índice simple de planes por alumno', () => {
  it('[migracion] reemplaza solo los dos índices compuestos y permite revertir y reaplicar sin alterar planes', async () => {
    await seedPlan();
    const anteriores = await indices();
    const datos = await persistedState();
    expect(datos.rows.plan).toHaveLength(1);
    expect(
      anteriores.filter((indice) =>
        compositeIndices.includes(indice.indexname),
      ),
    ).toHaveLength(2);

    await entorno.orm.migrator.up({ to: targetMigration });
    const esperados = [
      ...anteriores.filter(
        (indice) => !compositeIndices.includes(indice.indexname),
      ),
      {
        indexname: 'plan_alumno_id_index',
        indexdef:
          'CREATE INDEX plan_alumno_id_index ON public.plan USING btree (alumno_id)',
      },
    ].sort((a, b) => a.indexname.localeCompare(b.indexname));
    expect(await indices()).toEqual(esperados);
    expect(await persistedState()).toEqual(datos);

    await entorno.orm.migrator.down({ to: previousMigration });
    expect(await indices()).toEqual(anteriores);
    expect(await persistedState()).toEqual(datos);

    await entorno.orm.migrator.up({ to: targetMigration });
    expect(await indices()).toEqual(esperados);
    expect(await persistedState()).toEqual(datos);
    expect(
      entorno.orm
        .getMetadata()
        .get(Plan)
        .indexes.filter((indice) => indice.properties?.includes('alumno')),
    ).toEqual([{ name: 'plan_alumno_id_index', properties: ['alumno'] }]);
  }, 60_000);
});
