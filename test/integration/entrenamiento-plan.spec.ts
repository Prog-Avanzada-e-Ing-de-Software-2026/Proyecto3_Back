import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { EjercicioRealizado } from '../../src/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const previousMigration = 'Migration20261129210000';
const migration = 'Migration20261130010000';
const alta = new Date('2026-01-01T10:00:00Z');
let entorno: EntornoPostgres;

async function seed() {
  const em = entorno.orm.em.fork();
  const rol = Rol.crear({ nombre: 'Alumno' });
  rol.createdAt = alta;
  const usuarios = ['profesor', 'alumno'].map((nombre) => {
    const usuario = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol,
    });
    usuario.createdAt = alta;
    return usuario;
  });
  em.persist([rol, ...usuarios]);
  await em.flush();
  const profesor = Object.assign(new Profesor(), {
    nombre: 'Profesor',
    fechaNacimiento: '1980-01-01',
    numeroDocumento: '100',
    numeroTelefono: '123',
    fechaIngreso: alta,
    usuario: usuarios[0],
    createdAt: alta,
  });
  const alumno = Object.assign(new Alumno(), {
    nombre: 'Alumno',
    fechaNacimiento: '2000-01-01',
    numeroDocumento: '200',
    numeroTelefono: '456',
    fechaIngreso: alta,
    usuario: usuarios[1],
    profesorAsignado: profesor,
    createdAt: alta,
  });
  const objetivo = Object.assign(new ObjetivoPlan(), {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const categoria = Object.assign(new CategoriaEjercicio(), {
    nombre: 'General',
    createdAt: alta,
  });
  const unidad = Object.assign(new Unidad(), {
    nombre: 'Repeticiones',
    createdAt: alta,
  });
  const ejercicio = Object.assign(new Ejercicio(), {
    nombre: 'Sentadilla',
    categoria,
    unidad,
    createdAt: alta,
  });
  em.persist([profesor, alumno, objetivo, categoria, unidad, ejercicio]);
  await em.flush();
  // El plan se inserta por SQL para funcionar también cuando la prueba revierte
  // a un esquema anterior a la columna `comentario`; esa columna es nullable.
  const [insertado] = await em.getConnection().execute<{ id: number }[]>(
    `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
       alumno_id, profesor_id, objetivo_id, created_at, created_by_id,
       updated_at, updated_by_id, deleted_at, deleted_by_id)
     values (?, ?, 1, ?, ?, ?, ?, ?, ?, null, null, null, null) returning id`,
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
  const plan = em.getReference(Plan, insertado.id);
  return { em, alumno, plan, ejercicio, actorId: usuarios[0].id };
}

async function columns() {
  return entorno.orm.em
    .getConnection()
    .execute<
      {
        column_name: string;
        is_nullable: string;
        data_type: string;
        column_default: string | null;
      }[]
    >(
      `select column_name, is_nullable, data_type, column_default from information_schema.columns
     where table_schema = 'public' and table_name = 'entrenamiento' order by ordinal_position`,
    );
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(entorno.orm);
  await entorno.orm.migrator.up();
});

afterAll(async () => {
  if (entorno) await cerrarPostgres(entorno);
});

describe('entrenamiento asociado al plan sin semana ni día persistidos', () => {
  it('[RN-16] guarda y recupera el entrenamiento sin números y conserva las relaciones inversas', async () => {
    const { em, alumno, plan, actorId } = await seed();
    const entrenamiento = Object.assign(new Entrenamiento(), {
      fecha: alta,
      alumno,
      plan,
      comentario: 'Sesión completada',
      createdAt: alta,
      createdById: actorId,
    });
    em.persist(entrenamiento);
    await em.flush();
    const otro = em.fork();
    const guardado = await otro.findOneOrFail(Entrenamiento, entrenamiento.id);
    expect(guardado).toMatchObject({
      fecha: alta,
      comentario: 'Sesión completada',
      createdAt: alta,
      createdById: actorId,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    });
    expect(guardado.plan.id).toBe(plan.id);
    expect(guardado.alumno.id).toBe(alumno.id);
    expect(guardado).not.toHaveProperty('nroSemana');
    expect(guardado).not.toHaveProperty('nroDiaPlan');
    expect(
      (await columns()).map(({ column_name }) => column_name).sort(),
    ).toEqual(
      entorno.orm
        .getMetadata()
        .get(Entrenamiento)
        .props.filter(
          (property) => property.persist !== false && property.fieldNames,
        )
        .flatMap((property) => property.fieldNames)
        .sort(),
    );
    const conPlan = await otro.findOneOrFail(Plan, plan.id, {
      populate: ['entrenamientos'],
    });
    const conAlumno = await otro.findOneOrFail(Alumno, alumno.id, {
      populate: ['entrenamientos'],
    });
    expect(conPlan.entrenamientos.getItems().map((item) => item.id)).toEqual([
      entrenamiento.id,
    ]);
    expect(conAlumno.entrenamientos.getItems().map((item) => item.id)).toEqual([
      entrenamiento.id,
    ]);
  });

  it('elimina exclusivamente las dos columnas y conserva filas, auditoría, ejercicios, series e índices', async () => {
    await entorno.orm.migrator.down({ to: previousMigration });
    const { em, alumno, plan, ejercicio, actorId } = await seed();
    const connection = em.getConnection();
    await connection.execute(
      'insert into prescripcion_semanal (series, cantidad_objetivo, nro_semana, plan_id, created_at) values (3, 8, 7, ?, ?)',
      [plan.id, alta],
    );
    const prescripciones = await connection.execute(
      'select * from prescripcion_semanal',
    );
    const [insertado] = await connection.execute<{ id: number }[]>(
      `insert into entrenamiento (fecha, alumno_id, plan_id, nro_semana, nro_dia_plan, comentario,
       created_at, created_by_id, updated_at, updated_by_id, deleted_at, deleted_by_id)
       values (?, ?, ?, 3, 2, 'Histórico', ?, ?, ?, ?, ?, ?) returning id`,
      [alta, alumno.id, plan.id, alta, actorId, alta, actorId, alta, actorId],
    );
    const realizado = Object.assign(new EjercicioRealizado(), {
      entrenamiento: em.getReference(Entrenamiento, insertado.id),
      ejercicio,
      createdAt: alta,
      createdById: actorId,
    });
    const serie = Object.assign(new Serie(), {
      ejercicioRealizado: realizado,
      cantidad: 10,
      peso: 25,
      createdAt: alta,
    });
    em.persist([realizado, serie]);
    await em.flush();
    const [antes] = await connection.execute<Record<string, unknown>[]>(
      'select * from entrenamiento',
    );
    const ejercicios = await connection.execute(
      'select * from ejercicio_realizado',
    );
    const series = await connection.execute('select * from serie');
    const columnas = await columns();
    const indices = await connection.execute(
      `select indexname, indexdef from pg_indexes where tablename = 'entrenamiento' order by indexname`,
    );
    await entorno.orm.migrator.up();
    const { nro_semana, nro_dia_plan, ...conservado } = antes;
    expect([nro_semana, nro_dia_plan]).toEqual([3, 2]);
    expect(await connection.execute('select * from entrenamiento')).toEqual([
      conservado,
    ]);
    expect(
      await connection.execute('select * from ejercicio_realizado'),
    ).toEqual(ejercicios);
    expect(await connection.execute('select * from serie')).toEqual(series);
    expect(
      await connection.execute('select * from prescripcion_semanal'),
    ).toEqual(prescripciones);
    expect(await columns()).toEqual(
      columnas.filter(
        ({ column_name }) =>
          !['nro_semana', 'nro_dia_plan'].includes(column_name),
      ),
    );
    expect(
      await connection.execute(
        `select indexname, indexdef from pg_indexes where tablename = 'entrenamiento' order by indexname`,
      ),
    ).toEqual(indices);
    const borrador = Object.assign(new Entrenamiento(), {
      fecha: alta,
      alumno,
      plan,
      createdAt: alta,
    });
    em.persist(borrador);
    await em.flush();
    expect(
      await em.fork().findOneOrFail(Entrenamiento, borrador.id),
    ).toMatchObject({ id: borrador.id });
  });

  it.each([null, -1])(
    '[RN-16] rechaza plan %s sin persistir el entrenamiento',
    async (planId) => {
      const { em, alumno } = await seed();
      await expect(
        em
          .getConnection()
          .execute(
            `insert into entrenamiento (fecha, alumno_id, plan_id, created_at) values (?, ?, ?, ?)`,
            [alta, alumno.id, planId, alta],
          ),
      ).rejects.toThrow(
        planId === null ? /not-null constraint/ : /foreign key constraint/,
      );
      expect(await em.count(Entrenamiento, {})).toBe(0);
    },
  );

  it('[RN-16] impide borrar físicamente un plan referenciado', async () => {
    const { em, alumno, plan } = await seed();
    em.persist(
      Object.assign(new Entrenamiento(), {
        fecha: alta,
        alumno,
        plan,
        createdAt: alta,
      }),
    );
    await em.flush();
    await expect(
      em.getConnection().execute('delete from plan where id = ?', [plan.id]),
    ).rejects.toThrow(/foreign key constraint/);
    expect(await em.count(Plan, {})).toBe(1);
    expect(await em.count(Entrenamiento, {})).toBe(1);
  });

  it('restaura columnas enteras obligatorias sin valores por defecto al revertir una tabla vacía', async () => {
    await entorno.orm.migrator.down({ to: previousMigration });
    const restauradas = (await columns()).filter(({ column_name }) =>
      ['nro_semana', 'nro_dia_plan'].includes(column_name),
    );
    expect(restauradas).toHaveLength(2);
    expect(restauradas).toEqual(
      expect.arrayContaining([
        {
          column_name: 'nro_semana',
          is_nullable: 'NO',
          data_type: 'integer',
          column_default: null,
        },
        {
          column_name: 'nro_dia_plan',
          is_nullable: 'NO',
          data_type: 'integer',
          column_default: null,
        },
      ]),
    );
    await entorno.orm.migrator.up();
    expect(
      (await columns()).map(({ column_name }) => column_name),
    ).not.toContain('nro_semana');
    expect(
      (await columns()).map(({ column_name }) => column_name),
    ).not.toContain('nro_dia_plan');
  });

  it('rechaza el rollback poblado sin cambiar datos, columnas ni historial de migraciones', async () => {
    const { em, alumno, plan, actorId } = await seed();
    em.persist(
      Object.assign(new Entrenamiento(), {
        fecha: alta,
        alumno,
        plan,
        createdAt: alta,
        createdById: actorId,
        deletedAt: alta,
        deletedById: actorId,
      }),
    );
    await em.flush();
    const antes = await em
      .getConnection()
      .execute('select * from entrenamiento');
    const columnas = await columns();
    const historial = await entorno.orm.migrator.getExecuted();
    expect(historial.some(({ name }) => name === migration)).toBe(true);
    await expect(
      entorno.orm.migrator.down({ to: previousMigration }),
    ).rejects.toThrow(
      'Cannot restore entrenamiento week/day columns while rows exist; restore a backup instead.',
    );
    expect(
      await em.getConnection().execute('select * from entrenamiento'),
    ).toEqual(antes);
    expect(await columns()).toEqual(columnas);
    expect(await entorno.orm.migrator.getExecuted()).toEqual(historial);
  });
});
