import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { EntityManager } from '@mikro-orm/postgresql';
import { fechaHoyArgentina } from '../../src/common/application/tiempo/fecha-hoy-argentina.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { EjercicioRealizado } from '../../src/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { EjercicioPlanificado } from '../../src/modules/planes/domain/value-objects/ejercicio-planificado.vo.js';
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
  alumno2Id: number;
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
  const alumnoUsuario2 = Object.assign(
    Usuario.crear({
      email: 'alumno2@gym.test',
      passwordHash: 'hash',
      rol,
    }),
    { createdAt: alta },
  );
  em.persist([rol, actor, alumnoUsuario, alumnoUsuario2]);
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
  const alumno2 = Object.assign(new Alumno(), {
    nombre: 'Alumno Dos',
    fechaNacimiento: '2000-01-01',
    numeroDocumento: '201',
    numeroTelefono: '456',
    fechaIngreso: alta,
    profesorAsignado: profesor,
    usuario: alumnoUsuario2,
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
    alumno2,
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
    alumno2Id: alumno2.id,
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
  alumnoId = semilla.alumnoId,
): Promise<Plan> {
  const alumno = await em.findOneOrFail(Alumno, alumnoId, {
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
  alumnoId = semilla.alumnoId,
): Promise<Plan> {
  const em = entorno.orm.em.fork();
  const plan = await construirPlan(em, semilla, fechaDesde, alumnoId);
  const repositorio = new MikroOrmPlanRepository(em.getRepository(Plan));
  return await repositorio.registrar(plan);
}

function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(anio, mes - 1, dia));
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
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

  it('encuentra el plan vigente con extremos inclusivos', async () => {
    const semilla = await seed();
    const hoy = fechaHoyArgentina();
    const repositorio = new MikroOrmPlanRepository(
      entorno.orm.em.fork().getRepository(Plan),
    );

    const desdeHoy = await registrar(semilla, hoy);
    const hastaHoy = await registrar(semilla, sumarDias(hoy, -27), semilla.alumno2Id);

    expect(
      (await repositorio.findVigenteByAlumno(semilla.alumnoId, hoy))?.id,
    ).toBe(desdeHoy.id);
    expect(
      (await repositorio.findVigenteByAlumno(semilla.alumno2Id, hoy))?.id,
    ).toBe(hastaHoy.id);
  });

  it('excluye planes finalizados, futuros, dados de baja y de otro alumno', async () => {
    const semilla = await seed();
    const hoy = fechaHoyArgentina();
    const repositorio = new MikroOrmPlanRepository(
      entorno.orm.em.fork().getRepository(Plan),
    );

    const borrado = await registrar(semilla, sumarDias(hoy, -7));
    await entorno.orm.em
      .getConnection()
      .execute(
        'update plan set deleted_at = ?, deleted_by_id = ? where id = ?',
        [alta, semilla.actorId, borrado.id],
      );

    const vigente = await registrar(semilla, sumarDias(hoy, -7));
    await registrar(semilla, sumarDias(hoy, -60));
    await registrar(semilla, sumarDias(hoy, 30));
    await registrar(semilla, sumarDias(hoy, -7), semilla.alumno2Id);

    expect(
      (await repositorio.findVigenteByAlumno(semilla.alumnoId, hoy))?.id,
    ).toBe(vigente.id);
  });

  it('devuelve null cuando el alumno no tiene un plan vigente', async () => {
    const semilla = await seed();
    const hoy = fechaHoyArgentina();
    const repositorio = new MikroOrmPlanRepository(
      entorno.orm.em.fork().getRepository(Plan),
    );

    await registrar(semilla, sumarDias(hoy, -60));

    expect(
      await repositorio.findVigenteByAlumno(semilla.alumnoId, hoy),
    ).toBeNull();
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

describe('baja lógica de planes', () => {
  it('persiste la baja con auditoría y excluye el plan de las lecturas', async () => {
    const semilla = await seed();
    const plan = await registrar(semilla, '2026-01-01');
    const em = entorno.orm.em.fork();
    const repositorio = new MikroOrmPlanRepository(em.getRepository(Plan));
    const cargado = await repositorio.findById(plan.id);
    expect(cargado).not.toBeNull();

    const momento = new Date('2026-02-01T10:00:00Z');
    cargado!.asegurarPuedeDarseDeBaja(false);
    cargado!.deletedAt = momento;
    cargado!.deletedById = semilla.actorId;
    cargado!.updatedAt = momento;
    cargado!.updatedById = semilla.actorId;
    await repositorio.eliminar(cargado!);

    const lectura = entorno.orm.em.fork();
    const repositorioLectura = new MikroOrmPlanRepository(
      lectura.getRepository(Plan),
    );
    expect(await repositorioLectura.findById(plan.id)).toBeNull();
    expect(
      await repositorioLectura.findVigenteByAlumno(semilla.alumnoId, '2026-01-10'),
    ).toBeNull();

    const [fila] = await entorno.orm.em
      .getConnection()
      .execute<{ deleted_at: string | null; deleted_by_id: number | null }[]>(
        'select deleted_at, deleted_by_id from plan where id = ?',
        [plan.id],
      );
    expect(fila.deleted_at).not.toBeNull();
    expect(fila.deleted_by_id).toBe(semilla.actorId);
  });
});

describe('edición persistente de planes', () => {
  it('actualiza el plan y conserva número, alumno y entrenamientos', async () => {
    const semilla = await seed();
    const plan = await registrar(semilla, '2026-01-01');
    const [entrenamiento] = await entorno.orm.em
      .getConnection()
      .execute<{ id: number }[]>(
        `insert into entrenamiento (fecha, alumno_id, plan_id, created_at) values (?, ?, ?, ?) returning id`,
        [new Date(), semilla.alumnoId, plan.id, alta],
      );
    const [realizado] = await entorno.orm.em
      .getConnection()
      .execute<{ id: number }[]>(
        `insert into ejercicio_realizado (ejercicio_id, entrenamiento_id, created_at) values (?, ?, ?) returning id`,
        [semilla.fuerzaId, entrenamiento.id, alta],
      );
    await entorno.orm.em.getConnection().execute(
      `insert into serie (cantidad, peso, ejercicio_realizado_id, created_at) values (?, ?, ?, ?)`,
      [8, 60, realizado.id, alta],
    );

    const em = entorno.orm.em.fork();
    const repositorio = new MikroOrmPlanRepository(em.getRepository(Plan));
    const cargado = await repositorio.findById(plan.id);
    expect(cargado).not.toBeNull();

    const objetivo = await em.findOneOrFail(ObjetivoPlan, semilla.objetivoId);
    const movilidad = await em.findOneOrFail(Ejercicio, semilla.movilidadId);
    const core = await em.findOneOrFail(Ejercicio, semilla.coreId);
    const fuerza = await em.findOneOrFail(Ejercicio, semilla.fuerzaId);

    const diaId = cargado!.diasPlan.getItems()[0]!.id;
    const ahora = new Date('2026-01-15T10:00:00Z');
    const removidos = cargado!.actualizar({
      objetivo,
      fechaDesde: '2026-02-01',
      cantidadSemanas: 6,
      comentario: 'ajuste',
      movilidad: [movilidad],
      core: [core],
      dias: [{ id: diaId, fuerza: [fuerza] }],
      prescripcionesSemanales: [1, 2, 3, 4, 5, 6].map(() => ({
        series: 4,
        cantidadObjetivo: 8,
        rir: 1,
        segundosDeDescanso: 60,
      })),
      fechaDeNegocio: '2026-01-15',
      actorId: semilla.actorId,
      instanteDeEdicion: ahora,
    });

    cargado!.updatedAt = ahora;
    cargado!.updatedById = semilla.actorId;
    for (const dia of cargado!.diasPlan.getItems()) {
      if (dia.id !== undefined) {
        dia.updatedAt = ahora;
        dia.updatedById = semilla.actorId;
      }
    }

    await repositorio.actualizar(cargado!, removidos);

    const recargado = await entorno.orm.em
      .fork()
      .getRepository(Plan)
      .findOne(plan.id, {
        populate: [
          'alumno',
          'diasPlan',
          'prescripcionesSemanales',
          'movilidad',
          'core',
        ],
      });
    expect(recargado).not.toBeNull();
    expect(recargado!.numeroPlan).toBe(1);
    expect(recargado!.alumno.id).toBe(semilla.alumnoId);
    expect(recargado!.fechaHasta).toBe('2026-03-14');
    expect(recargado!.prescripcionesSemanales.getItems()).toHaveLength(6);
    expect(await entorno.orm.em.count(Entrenamiento, { plan: plan.id })).toBe(1);
    expect(
      await entorno.orm.em.count(EjercicioRealizado, {
        entrenamiento: entrenamiento.id,
      }),
    ).toBe(1);
    expect(
      await entorno.orm.em.count(Serie, { ejercicioRealizado: realizado.id }),
    ).toBe(1);
    expect(await entorno.orm.em.count(EjercicioPlanificado, {})).toBe(3);
  });

  it('rechaza el solapamiento excluyendo el propio plan', async () => {
    const semilla = await seed();
    const plan = await registrar(semilla, '2026-01-01');
    await registrar(semilla, '2026-01-29');

    const em = entorno.orm.em.fork();
    const repositorio = new MikroOrmPlanRepository(em.getRepository(Plan));
    const cargado = await repositorio.findById(plan.id);
    expect(cargado).not.toBeNull();

    const objetivo = await em.findOneOrFail(ObjetivoPlan, semilla.objetivoId);
    const movilidad = await em.findOneOrFail(Ejercicio, semilla.movilidadId);
    const core = await em.findOneOrFail(Ejercicio, semilla.coreId);
    const fuerza = await em.findOneOrFail(Ejercicio, semilla.fuerzaId);

    const removidos = cargado!.actualizar({
      objetivo,
      fechaDesde: '2026-01-20',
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
      fechaDeNegocio: '2026-01-15',
      actorId: semilla.actorId,
      instanteDeEdicion: new Date('2026-01-15T10:00:00Z'),
    });

    await expect(
      repositorio.actualizar(cargado!, removidos),
    ).rejects.toMatchObject({ codigo: 'PLAN_SOLAPADO' });
  });
});
