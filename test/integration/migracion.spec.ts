import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  cerrarPostgres,
  iniciarPostgres,
  POSTGRES_IMAGE,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const TABLAS_ESPERADAS = [
  'alumno',
  'categoria_ejercicio',
  'dia_del_plan',
  'dia_del_plan_ejercicio',
  'ejercicio',
  'ejercicio_planificado',
  'ejercicio_realizado',
  'entrenamiento',
  'material',
  'objetivo_plan',
  'permiso',
  'plan',
  'plan_core',
  'plan_movilidad',
  'prescripcion_semanal',
  'profesor',
  'rol',
  'rol_permiso',
  'serie',
  'unidad',
  'usuario',
];

const INDICES_ESPERADOS = [
  'alumno_profesor_asignado_index',
  'categoria_ejercicio_nombre_lower_unique',
  'dia_del_plan_ejercicio_inclusion_unique',
  'ejercicio_categoria_id_index',
  'ejercicio_nombre_lower_unique',
  'ejercicio_planificado_ejercicio_index',
  'ejercicio_realizado_ejercicio_index',
  'entrenamiento_alumno_fecha_index',
  'entrenamiento_plan_id_index',
  'material_nombre_lower_unique',
  'objetivo_plan_nombre_lower_unique',
  'plan_alumno_id_index',
  'plan_alumno_numero_unique',
  'plan_core_inclusion_unique',
  'plan_movilidad_inclusion_unique',
  'plan_profesor_id_index',
  'prescripcion_semanal_plan_semana_unique',
  'serie_ejercicio_realizado_index',
  'unidad_nombre_lower_unique',
];

const INDICES_ELIMINADOS = [
  'dia_del_plan_plan_orden_index',
  'ejercicio_material_id_index',
  'ejercicio_unidad_id_index',
  'plan_objetivo_id_index',
];

async function tablasDeNegocio(entorno: EntornoPostgres): Promise<string[]> {
  const filas = await entorno.orm.em
    .getConnection()
    .execute<{ tablename: string }[]>(
      `select tablename from pg_tables where schemaname = 'public' and tablename <> 'mikro_orm_migrations' order by tablename;`,
    );

  return filas.map((fila) => fila.tablename);
}

async function indicesDeNegocio(entorno: EntornoPostgres): Promise<string[]> {
  const filas = await entorno.orm.em
    .getConnection()
    .execute<{ indexname: string }[]>(
      `select indexname from pg_indexes where schemaname = 'public' order by indexname;`,
    );

  return filas.map((fila) => fila.indexname);
}

describe(`migración de add-usuario-identity sobre PostgreSQL 18 (${POSTGRES_IMAGE})`, () => {
  let entorno: EntornoPostgres;

  beforeAll(async () => {
    entorno = await iniciarPostgres();
  }, 180_000);

  afterAll(async () => {
    await cerrarPostgres(entorno);
  });

  it('[migracion] aplica y crea las tablas de negocio sin insertar filas', async () => {
    await entorno.orm.migrator.up();

    expect(await tablasDeNegocio(entorno)).toEqual(TABLAS_ESPERADAS);

    for (const tabla of TABLAS_ESPERADAS) {
      const [fila] = await entorno.orm
        .em!.getConnection()
        .execute<{ total: string }[]>(
          `select count(*)::text as total from "${tabla}";`,
        );

      expect(fila.total, `la tabla ${tabla} debe quedar vacía`).toBe('0');
    }
  }, 120_000);

  it('[migracion] declara los índices de búsqueda y de integridad', async () => {
    const indices = await indicesDeNegocio(entorno);

    expect(
      indices.filter((indice) => INDICES_ESPERADOS.includes(indice)),
    ).toEqual(INDICES_ESPERADOS);
    expect(
      indices.filter((indice) => INDICES_ELIMINADOS.includes(indice)),
    ).toEqual([]);
  }, 60_000);

  it('[migracion] agrega el comentario y la exclusión de períodos por alumno', async () => {
    const columnas = await entorno.orm.em
      .getConnection()
      .execute<{ is_nullable: string }[]>(
        `select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'plan' and column_name = 'comentario';`,
      );
    expect(columnas).toHaveLength(1);
    expect(columnas[0].is_nullable).toBe('YES');

    const restricciones = await entorno.orm.em
      .getConnection()
      .execute<{ contype: string }[]>(
        `select contype from pg_constraint where conname = 'plan_alumno_periodo_exclude';`,
      );
    expect(restricciones).toHaveLength(1);
    expect(restricciones[0].contype).toBe('x');
  }, 60_000);

  it('[migracion] revierte los índices retirados y los deja fuera al reaplicar', async () => {
    await entorno.orm.migrator.down({ to: 'Migration20261127120000' });

    const revertidos = await indicesDeNegocio(entorno);
    expect(
      revertidos.filter((indice) => INDICES_ELIMINADOS.includes(indice)).sort(),
      'la reversión recrea los cuatro índices',
    ).toEqual([...INDICES_ELIMINADOS].sort());

    await entorno.orm.migrator.up();

    const reaplicados = await indicesDeNegocio(entorno);
    expect(
      reaplicados.filter((indice) => INDICES_ELIMINADOS.includes(indice)),
    ).toEqual([]);
  }, 60_000);

  it('[migracion] revierte sin dejar ninguna tabla del cambio', async () => {
    await entorno.orm.migrator.down({ to: 0 });

    expect(await tablasDeNegocio(entorno)).toEqual([]);
  }, 60_000);
});
