import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { EntityManager } from '@mikro-orm/postgresql';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { PlanFactory } from '../../src/modules/planes/domain/factories/plan.factory.js';
import { MikroOrmPlanRepository } from '../../src/modules/planes/infrastructure/repositories/mikro-orm-plan.repository.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const alta = new Date('2026-01-01T10:00:00Z');

let entorno: EntornoPostgres;

interface Semilla {
  actorId: number;
  alumnoId: number;
  profesorId: number;
  objetivoId: number;
  movilidadId: number;
  coreId: number;
  fuerzaId: number;
}

async function seed(): Promise<Semilla> {
  const em = entorno.orm.em.fork();
  const rol = Object.assign(Rol.crear({ nombre: 'Profesor' }), {
    createdAt: alta,
  });
  const actor = Object.assign(
    Usuario.crear({ email: 'profesor@gym.test', passwordHash: 'hash', rol }),
    { createdAt: alta },
  );
  const alumnoUsuario = Object.assign(
    Usuario.crear({
      email: 'alumno@gym.test',
      passwordHash: 'hash',
      rol,
    }),
    { createdAt: alta },
  );
  em.persist([rol, actor, alumnoUsuario]);
  await em.flush();

  const profesor = Object.assign(new Profesor(), {
    nombre: 'Profesor',
    fechaNacimiento: '1980-01-01',
    numeroDocumento: '100',
    numeroTelefono: '123',
    fechaIngreso: alta,
    usuario: actor,
    createdAt: alta,
  });
  const alumno = Object.assign(new Alumno(), {
    nombre: 'Alumno',
    fechaNacimiento: '2000-01-01',
    numeroDocumento: '200',
    numeroTelefono: '456',
    fechaIngreso: alta,
    profesorAsignado: profesor,
    usuario: alumnoUsuario,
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
  const crearEjercicio = (nombre: string) =>
    Object.assign(new Ejercicio(), {
      nombre,
      categoria,
      unidad,
      createdAt: alta,
    });
  const movilidad = crearEjercicio('Movilidad');
  const core = crearEjercicio('Core');
  const fuerza = crearEjercicio('Sentadilla');
  em.persist([
    profesor,
    alumno,
    objetivo,
    categoria,
    unidad,
    movilidad,
    core,
    fuerza,
  ]);
  await em.flush();

  return {
    actorId: actor.id,
    alumnoId: alumno.id,
    profesorId: profesor.id,
    objetivoId: objetivo.id,
    movilidadId: movilidad.id,
    coreId: core.id,
    fuerzaId: fuerza.id,
  };
}

async function construirPlan(
  em: EntityManager,
  semilla: Semilla,
  fechaDesde: string,
): Promise<Plan> {
  const alumno = await em.findOneOrFail(Alumno, semilla.alumnoId, {
    populate: ['profesorAsignado'],
  });
  const profesor = await em.findOneOrFail(Profesor, semilla.profesorId);
  const objetivo = await em.findOneOrFail(ObjetivoPlan, semilla.objetivoId);
  const movilidad = await em.findOneOrFail(Ejercicio, semilla.movilidadId);
  const core = await em.findOneOrFail(Ejercicio, semilla.coreId);
  const fuerza = await em.findOneOrFail(Ejercicio, semilla.fuerzaId);

  return PlanFactory.crear({
    alumno,
    profesor,
    objetivo,
    fechaDesde,
    cantidadSemanas: 4,
    comentario: null,
    movilidad: [movilidad],
    core: [core],
    dias: [{ fuerza: [fuerza] }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    actorId: semilla.actorId,
    ahora: new Date(),
  });
}

async function registrar(
  semilla: Semilla,
  fechaDesde: string,
): Promise<Plan> {
  const em = entorno.orm.em.fork();
  const plan = await construirPlan(em, semilla, fechaDesde);
  const repositorio = new MikroOrmPlanRepository(em.getRepository(Plan));
  return await repositorio.registrar(plan);
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(entorno.orm);
});

afterAll(async () => {
  if (entorno) await cerrarPostgres(entorno);
});

describe('registro persistente de planes', () => {
  it('numera de forma sucesiva y cuenta los planes dados de baja', async () => {
    const semilla = await seed();
    const primero = await registrar(semilla, '2026-01-01');
    expect(primero.numeroPlan).toBe(1);

    await entorno.orm.em
      .getConnection()
      .execute(
        'update plan set deleted_at = ?, deleted_by_id = ? where id = ?',
        [alta, semilla.actorId, primero.id],
      );

    const segundo = await registrar(semilla, '2026-01-01');
    expect(segundo.numeroPlan).toBe(2);
  });

  it('rechaza un período solapado y acepta uno contiguo', async () => {
    const semilla = await seed();
    await registrar(semilla, '2026-01-01');

    await expect(registrar(semilla, '2026-01-20')).rejects.toMatchObject({
      codigo: 'PLAN_SOLAPADO',
      categoria: 'conflicto',
    });

    const contiguo = await registrar(semilla, '2026-01-29');
    expect(contiguo.numeroPlan).toBe(2);
  });

  it('serializa altas concurrentes del mismo alumno: exactamente una gana', async () => {
    const semilla = await seed();

    const resultados = await Promise.allSettled([
      registrar(semilla, '2026-01-01'),
      registrar(semilla, '2026-01-01'),
    ]);

    const cumplidas = resultados.filter(
      (resultado) => resultado.status === 'fulfilled',
    );
    const rechazadas = resultados.filter(
      (resultado) => resultado.status === 'rejected',
    );

    expect(cumplidas).toHaveLength(1);
    expect(rechazadas).toHaveLength(1);
    if (rechazadas[0].status === 'rejected') {
      expect(rechazadas[0].reason).toMatchObject({ codigo: 'PLAN_SOLAPADO' });
    }

    const total = await entorno.orm.em.count(Plan, {});
    expect(total).toBe(1);
    const [fila] = await entorno.orm.em
      .getConnection()
      .execute<{ numero_plan: number }[]>(
        'select numero_plan from plan',
      );
    expect(fila.numero_plan).toBe(1);
  });
});
