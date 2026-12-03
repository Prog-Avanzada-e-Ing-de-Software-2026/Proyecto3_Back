import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { IsolationLevel } from '@mikro-orm/core';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { DiaDelPlan } from '../../src/modules/planes/domain/entities/dia-del-plan.entity.js';
import { EjercicioPlanificado } from '../../src/modules/planes/domain/value-objects/ejercicio-planificado.vo.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const previousMigration = 'Migration20261128120000';
const alta = new Date('2026-01-01T10:00:00Z');
const pivots = [
  'plan_movilidad',
  'plan_core',
  'dia_del_plan_ejercicio',
] as const;
let entorno: EntornoPostgres;

async function seed() {
  const em = entorno.orm.em.fork();
  const rol = Rol.crear({ nombre: 'Administrador' });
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
    createdById: usuarios[0].id,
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
    createdById: usuarios[0].id,
  });
  const objetivo = Object.assign(new ObjetivoPlan(), {
    nombre: 'Hipertrofia',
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
    createdById: usuarios[0].id,
  });
  em.persist([profesor, alumno, objetivo, categoria, unidad, ejercicio]);
  await em.flush();
  // SQL explícito: `seed()` también corre tras revertir a un esquema anterior a
  // la columna `comentario`. Los períodos no se solapan (RN-09).
  const ids: number[] = [];
  for (const numeroPlan of [1, 2]) {
    const [insertado] = await em.getConnection().execute<{ id: number }[]>(
      `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
         alumno_id, profesor_id, objetivo_id, created_at, created_by_id)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?) returning id`,
      [
        numeroPlan === 1 ? '2026-01-01' : '2026-02-01',
        numeroPlan === 1 ? '2026-01-31' : '2026-02-28',
        numeroPlan,
        alta,
        alumno.id,
        profesor.id,
        objetivo.id,
        alta,
        usuarios[0].id,
      ],
    );
    ids.push(insertado.id);
  }
  const planes = await em.find(
    Plan,
    { id: { $in: ids } },
    { orderBy: { numeroPlan: 'asc' }, filters: false },
  );
  const dias = [1, 2].map((orden) =>
    Object.assign(new DiaDelPlan(), {
      orden,
      plan: planes[0],
      createdAt: alta,
      createdById: usuarios[0].id,
    }),
  );
  planes[0].diasPlan.add(dias);
  em.persist(dias);
  await em.flush();
  return { em, planes, dias, ejercicio, actorId: usuarios[0].id };
}

function inclusion(ejercicio: Ejercicio, orden: number, actorId: number) {
  return Object.assign(new EjercicioPlanificado(), {
    ejercicio,
    orden,
    createdAt: alta,
    createdById: actorId,
  });
}

async function auditRows() {
  return entorno.orm.em
    .getConnection()
    .execute(`select * from ejercicio_planificado order by id`);
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await entorno.orm.migrator.up();
  await vaciarTablas(entorno.orm);
});

afterAll(async () => {
  if (entorno) await cerrarPostgres(entorno);
});

describe('composición persistida del plan', () => {
  it('[RN-02] recupera movilidad, core y fuerza por día en orden y sin contenedores en el VO', async () => {
    const { em, planes, dias, ejercicio, actorId } = await seed();
    const movilidad = [
      inclusion(ejercicio, 2, actorId),
      inclusion(ejercicio, 1, actorId),
    ];
    const core = inclusion(ejercicio, 1, actorId);
    const fuerza = dias.map(() => inclusion(ejercicio, 1, actorId));
    planes[0].movilidad.add(movilidad);
    planes[0].core.add(core);
    dias.forEach((dia, i) => dia.ejercicios.add(fuerza[i]));
    await em.flush();
    const antes = await auditRows();

    const plan = await em.fork().findOneOrFail(Plan, planes[0].id, {
      populate: ['movilidad', 'core', 'diasPlan.ejercicios'],
    });
    expect(plan.movilidad.getItems().map((item) => item.id)).toEqual([
      movilidad[1].id,
      movilidad[0].id,
    ]);
    expect(plan.core.getItems().map((item) => item.id)).toEqual([core.id]);
    for (const dia of plan.diasPlan) {
      const originalIndex = dias.findIndex(
        (original) => original.id === dia.id,
      );
      expect(dia.ejercicios.getItems().map((item) => item.id)).toEqual([
        fuerza[originalIndex].id,
      ]);
    }
    expect(await auditRows()).toEqual(antes);
    expect(plan.core.getItems()[0]).not.toHaveProperty('plan');
    expect(plan.core.getItems()[0]).not.toHaveProperty('diaDelPlan');
    expect(plan.core.getItems()[0]).not.toHaveProperty('bloque');
  });

  it.each(['core', 'otro-plan', 'dia', 'otro-dia'] as const)(
    '[RN-02] rechaza compartir una inclusión con %s y revierte la escritura',
    async (destino) => {
      const { em, planes, dias, ejercicio, actorId } = await seed();
      const item = inclusion(ejercicio, 1, actorId);
      if (destino === 'otro-dia') dias[0].ejercicios.add(item);
      else planes[0].movilidad.add(item);
      await em.flush();
      const antes = await auditRows();
      const otro = em.fork();
      const referencia = otro.getReference(EjercicioPlanificado, item.id);
      if (destino === 'dia' || destino === 'otro-dia') {
        const dia = await otro.findOneOrFail(DiaDelPlan, dias[1].id, {
          populate: ['ejercicios'],
        });
        dia.ejercicios.add(referencia);
      } else {
        const plan = await otro.findOneOrFail(
          Plan,
          planes[destino === 'otro-plan' ? 1 : 0].id,
          {
            populate: ['movilidad', 'core'],
          },
        );
        if (destino === 'core') plan.core.add(referencia);
        else plan.movilidad.add(referencia);
      }
      await expect(otro.flush()).rejects.toThrow();
      expect(await auditRows()).toEqual(antes);
      const rows = await em.getConnection().execute<{ total: number }[]>(
        `
        select count(*)::int as total from (
          select ejercicio_planificado_id from plan_movilidad union all
          select ejercicio_planificado_id from plan_core union all
          select ejercicio_planificado_id from dia_del_plan_ejercicio
        ) asociaciones where ejercicio_planificado_id = ?`,
        [item.id],
      );
      expect(rows[0].total).toBe(1);
    },
  );

  it('[RN-02] permite inclusiones distintas del mismo ejercicio en planes diferentes', async () => {
    const { em, planes, ejercicio, actorId } = await seed();
    const items = planes.map(() => inclusion(ejercicio, 1, actorId));
    planes.forEach((plan, i) => plan.movilidad.add(items[i]));
    await em.flush();
    const recuperados = await em
      .fork()
      .find(Plan, {}, { populate: ['movilidad'], orderBy: { id: 'asc' } });
    expect(
      recuperados.map((plan) =>
        plan.movilidad.getItems().map((item) => item.id),
      ),
    ).toEqual(items.map((item) => [item.id]));
    expect(items[0].id).not.toBe(items[1].id);
  });

  it.each([
    IsolationLevel.READ_COMMITTED,
    IsolationLevel.REPEATABLE_READ,
    IsolationLevel.SERIALIZABLE,
  ])(
    '[RN-02] serializa asociaciones concurrentes en bloques diferentes bajo %s',
    async (isolationLevel) => {
      const { em, planes, ejercicio, actorId } = await seed();
      const item = inclusion(ejercicio, 1, actorId);
      em.persist(item);
      await em.flush();
      let arrived = 0;
      let release!: () => void;
      const ready = new Promise<void>((resolve) => {
        release = resolve;
      });
      const attempts = ['plan_movilidad', 'plan_core'].map((table) =>
        em.fork().transactional(
          async (tx) => {
            if (++arrived === 2) release();
            await ready;
            await tx
              .getConnection()
              .execute(
                `insert into ${table} (plan_id, ejercicio_planificado_id) values (?, ?)`,
                [planes[0].id, item.id],
                'all',
                tx.getTransactionContext(),
              );
          },
          { isolationLevel },
        ),
      );
      const results = await Promise.allSettled(attempts);
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(
        results.filter((result) => result.status === 'rejected'),
      ).toHaveLength(1);
      const rows = await em.getConnection().execute<{ total: number }[]>(`
      select (select count(*) from plan_movilidad) + (select count(*) from plan_core) as total`);
      expect(Number(rows[0].total)).toBe(1);
    },
  );
});

describe('migración de las pertenencias existentes', () => {
  it('[RN-02] migra y revierte bloques sin perder inclusiones, orden ni auditoría', async () => {
    await entorno.orm.migrator.down({ to: previousMigration });
    const { em, planes, dias, ejercicio, actorId } = await seed();
    for (const [i, bloque] of ['movilidad', 'core', 'fuerza'].entries()) {
      await em.getConnection().execute(
        `insert into ejercicio_planificado
        (orden, bloque, ejercicio_id, plan_id, dia_del_plan_id, created_at, created_by_id,
         updated_at, updated_by_id, deleted_at, deleted_by_id)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          i + 1,
          bloque,
          ejercicio.id,
          i < 2 ? planes[0].id : null,
          i === 2 ? dias[0].id : null,
          alta,
          actorId,
          alta,
          actorId,
          i === 1 ? alta : null,
          i === 1 ? actorId : null,
        ],
      );
    }
    const anteriores = await auditRows();
    await entorno.orm.migrator.up();
    const plan = await em.fork().findOneOrFail(Plan, planes[0].id, {
      populate: ['movilidad', 'core', 'diasPlan.ejercicios'],
      filters: false,
    });
    expect(plan.movilidad.getItems().map((item) => item.orden)).toEqual([1]);
    expect(plan.core.getItems().map((item) => item.orden)).toEqual([2]);
    expect(
      plan.diasPlan
        .getItems()
        .flatMap((dia) => dia.ejercicios.getItems().map((item) => item.orden)),
    ).toEqual([3]);
    for (const pivot of pivots) {
      const [row] = await em
        .getConnection()
        .execute<{ total: string }[]>(`select count(*) as total from ${pivot}`);
      expect(Number(row.total)).toBe(1);
    }
    await entorno.orm.migrator.down({ to: previousMigration });
    expect(await auditRows()).toEqual(anteriores);
    await entorno.orm.migrator.up();
  });

  it('[RN-02] aborta atómicamente ante bloque y contenedor incompatibles', async () => {
    await entorno.orm.migrator.down({ to: previousMigration });
    const { em, dias, ejercicio, actorId } = await seed();
    await em.getConnection().execute(
      `insert into ejercicio_planificado
      (orden, bloque, ejercicio_id, dia_del_plan_id, created_at, created_by_id)
      values (1, 'movilidad', ?, ?, ?, ?)`,
      [ejercicio.id, dias[0].id, alta, actorId],
    );
    const antes = await auditRows();
    await expect(entorno.orm.migrator.up()).rejects.toThrow(/incompatibles/);
    expect(await auditRows()).toEqual(antes);
    const [row] = await em
      .getConnection()
      .execute<{ tabla: string | null }[]>(
        `select to_regclass('public.plan_movilidad')::text as tabla`,
      );
    expect(row.tabla).toBeNull();
    await em
      .getConnection()
      .execute(`update ejercicio_planificado set bloque = 'fuerza'`);
    await entorno.orm.migrator.up();
  });
});

describe('regresiones de la verificación independiente', () => {
  it('[RN-02] conserva el desempate por identificador y las colecciones de cada día', async () => {
    const { em, planes, dias, ejercicio, actorId } = await seed();
    const items = [
      inclusion(ejercicio, 2, actorId),
      inclusion(ejercicio, 1, actorId),
      inclusion(ejercicio, 1, actorId),
    ];
    planes[0].movilidad.add(items);
    planes[0].core.add(inclusion(ejercicio, 7, actorId));
    dias.forEach((d, i) =>
      d.ejercicios.add(inclusion(ejercicio, i + 3, actorId)),
    );
    await em.flush();
    const p = await em.fork().findOneOrFail(Plan, planes[0].id, {
      populate: ['movilidad', 'core', 'diasPlan.ejercicios'],
    });
    expect(p.movilidad.getItems().map((i) => i.id)).toEqual([
      items[1].id,
      items[2].id,
      items[0].id,
    ]);
    expect(p.core.getItems().map((i) => i.orden)).toEqual([7]);
    for (const d of p.diasPlan)
      expect(d.ejercicios.getItems().map((i) => i.orden)).toEqual([
        dias.findIndex((x) => x.id === d.id) + 3,
      ]);
  });
  it('[RN-02] permite reasociar sin perder auditoría y rechaza compartir mediante UPDATE', async () => {
    const { em, planes, dias, ejercicio, actorId } = await seed();
    const a = inclusion(ejercicio, 4, actorId),
      b = inclusion(ejercicio, 8, actorId);
    planes[0].movilidad.add(a);
    planes[0].core.add(b);
    await em.flush();
    const before = await auditRows();
    const c = em.getConnection();
    await expect(
      c.execute(
        'update plan_core set ejercicio_planificado_id = ? where ejercicio_planificado_id = ?',
        [a.id, b.id],
      ),
    ).rejects.toThrow();
    expect(await auditRows()).toEqual(before);
    expect(
      await c.execute('select ejercicio_planificado_id from plan_core'),
    ).toEqual([{ ejercicio_planificado_id: b.id }]);
    await c.execute(
      'update plan_movilidad set plan_id = ? where ejercicio_planificado_id = ?',
      [planes[1].id, a.id],
    );
    expect(await c.execute('select plan_id from plan_movilidad')).toEqual([
      { plan_id: planes[1].id },
    ]);
    const fresh = em.fork();
    const p = await fresh.findOneOrFail(Plan, planes[1].id, {
      populate: ['movilidad'],
    });
    p.movilidad.removeAll();
    await fresh.flush();
    expect(await auditRows()).toEqual(before);
    const next = em.fork();
    const d = await next.findOneOrFail(DiaDelPlan, dias[1].id, {
      populate: ['ejercicios'],
    });
    d.ejercicios.add(next.getReference(EjercicioPlanificado, a.id));
    await next.flush();
    expect(await auditRows()).toEqual(before);
    expect(
      await c.execute(
        'select ejercicio_planificado_id from dia_del_plan_ejercicio',
      ),
    ).toEqual([{ ejercicio_planificado_id: a.id }]);
  });
  it('[RN-02] revierte y reaplica inclusiones nuevas conservando los seis campos de auditoría', async () => {
    const { em, planes, dias, ejercicio, actorId } = await seed();
    const items = [1, 2, 3].map((i) =>
      Object.assign(inclusion(ejercicio, i, actorId), {
        updatedAt: alta,
        updatedById: actorId,
        deletedAt: alta,
        deletedById: actorId,
      }),
    );
    planes[0].movilidad.add(items[0]);
    planes[1].core.add(items[1]);
    dias[1].ejercicios.add(items[2]);
    await em.flush();
    const before = await auditRows();
    await entorno.orm.migrator.down({ to: previousMigration });
    const legacy = await auditRows();
    expect(
      legacy.map(
        ({
          bloque: _bloque,
          plan_id: _planId,
          dia_del_plan_id: _diaId,
          ...row
        }) => row,
      ),
    ).toEqual(before);
    expect(legacy.map((r) => [r.bloque, r.plan_id, r.dia_del_plan_id])).toEqual(
      [
        ['movilidad', planes[0].id, null],
        ['core', planes[1].id, null],
        ['fuerza', null, dias[1].id],
      ],
    );
    await entorno.orm.migrator.up();
    expect(await auditRows()).toEqual(before);
  });
  it('[RN-02] aborta la reversión de una inclusión huérfana sin pérdida de datos', async () => {
    const { em, planes, ejercicio, actorId } = await seed();
    const a = inclusion(ejercicio, 1, actorId);
    planes[0].movilidad.add(a);
    await em.flush();
    planes[0].movilidad.removeAll();
    await em.flush();
    const before = await auditRows();
    await expect(
      entorno.orm.migrator.down({ to: previousMigration }),
    ).rejects.toThrow(/incompatibles/);
    expect(await auditRows()).toEqual(before);
    expect(
      await em
        .getConnection()
        .execute(
          "select count(*)::int as n from information_schema.columns where table_name='ejercicio_planificado' and column_name='bloque'",
        ),
    ).toEqual([{ n: 0 }]);
  });
});
