import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import type { ActorConPerfil } from '../../src/common/domain/perfiles/actor-con-perfil.type.js';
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
  actor1Id: number;
  actor2Id: number;
  alumno1UsuarioId: number;
  alumno1Id: number;
  alumno2Id: number;
  profesor1Id: number;
  profesor2Id: number;
}

async function seed(): Promise<Semilla> {
  const em = entorno.orm.em.fork();
  const rol = Object.assign(Rol.crear({ nombre: 'Profesor' }), {
    createdAt: alta,
  });
  const crearUsuario = (email: string) => {
    const usuario = Usuario.crear({ email, passwordHash: 'hash', rol });
    usuario.createdAt = alta;
    return usuario;
  };
  const actor1 = crearUsuario('prof1@gym.test');
  const actor2 = crearUsuario('prof2@gym.test');
  const alumno1Usuario = crearUsuario('alumno1@gym.test');
  const alumno2Usuario = crearUsuario('alumno2@gym.test');
  em.persist([rol, actor1, actor2, alumno1Usuario, alumno2Usuario]);
  await em.flush();

  const crearProfesor = (documento: string, usuario: Usuario) =>
    Object.assign(new Profesor(), {
      nombre: `Profesor ${documento}`,
      fechaNacimiento: '1980-01-01',
      numeroDocumento: documento,
      numeroTelefono: '123',
      fechaIngreso: alta,
      usuario,
      createdAt: alta,
    });
  const profesor1 = crearProfesor('100', actor1);
  const profesor2 = crearProfesor('101', actor2);

  const crearAlumno = (
    nombre: string,
    documento: string,
    usuario: Usuario,
    profesor: Profesor,
  ) =>
    Object.assign(new Alumno(), {
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento: documento,
      numeroTelefono: '456',
      fechaIngreso: alta,
      profesorAsignado: profesor,
      usuario,
      createdAt: alta,
    });
  const alumno1 = crearAlumno('Alumno Uno', '200', alumno1Usuario, profesor1);
  const alumno2 = crearAlumno('Alumno Dos', '201', alumno2Usuario, profesor2);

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
    profesor1,
    profesor2,
    alumno1,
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
    actor1Id: actor1.id,
    actor2Id: actor2.id,
    alumno1UsuarioId: alumno1Usuario.id,
    alumno1Id: alumno1.id,
    alumno2Id: alumno2.id,
    profesor1Id: profesor1.id,
    profesor2Id: profesor2.id,
  };
}

async function registrarPlan(
  semilla: Semilla,
  alumnoId: number,
  profesorId: number,
  fechaDesde: string,
): Promise<Plan> {
  const em = entorno.orm.em.fork();
  const alumno = await em.findOneOrFail(Alumno, alumnoId, {
    populate: ['profesorAsignado'],
  });
  const profesor = await em.findOneOrFail(Profesor, profesorId);
  const objetivo = await em.findOneOrFail(ObjetivoPlan, { nombre: 'Fuerza' });
  const movilidad = await em.findOneOrFail(Ejercicio, { nombre: 'Movilidad' });
  const core = await em.findOneOrFail(Ejercicio, { nombre: 'Core' });
  const fuerza = await em.findOneOrFail(Ejercicio, { nombre: 'Sentadilla' });
  const plan = PlanFactory.crear({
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
    actorId: semilla.actor1Id,
    ahora: new Date(),
  });
  return await new MikroOrmPlanRepository(em.getRepository(Plan)).registrar(
    plan,
  );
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

function lector() {
  const em = entorno.orm.em.fork();
  return {
    em,
    listado: new MikroOrmPlanRepository(em.getRepository(Plan)),
    repositorio: new MikroOrmPlanRepository(em.getRepository(Plan)),
  };
}

describe('listado y detalle de planes', () => {
  it('el profesor ve solo los planes de sus alumnos asignados', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const plan2 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-02-01',
    );
    await registrarPlan(
      semilla,
      semilla.alumno2Id,
      semilla.profesor2Id,
      '2026-01-01',
    );
    const actor: ActorConPerfil = { tipo: 'profesor', id: semilla.profesor1Id };
    const { listado } = lector();

    const pagina = await listado.listar({ actor, page: 1, limit: 10, soloPropios: true });

    expect(pagina.items.map((item) => item.id)).toEqual([plan2.id, plan1.id]);
    expect(pagina.total).toBe(2);
  });

  it('el alumno ve sus propios planes y se excluyen los dados de baja', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const plan2 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-02-01',
    );
    await entorno.orm.em
      .getConnection()
      .execute(
        'update plan set deleted_at = ?, deleted_by_id = ? where id = ?',
        [alta, semilla.actor1Id, plan2.id],
      );
    const actor: ActorConPerfil = { tipo: 'alumno', id: semilla.alumno1Id };
    const { listado } = lector();

    const pagina = await listado.listar({ actor, page: 1, limit: 10, soloPropios: true });

    expect(pagina.items.map((item) => item.id)).toEqual([plan1.id]);
    expect(pagina.total).toBe(1);
  });

  it('pagina el listado con orden por fecha descendente e identificador', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const plan2 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-02-01',
    );
    const actor: ActorConPerfil = { tipo: 'profesor', id: semilla.profesor1Id };
    const { listado } = lector();

    const primera = await listado.listar({ actor, page: 1, limit: 1, soloPropios: true });
    const segunda = await listado.listar({ actor, page: 2, limit: 1, soloPropios: true });

    expect(primera.items.map((item) => item.id)).toEqual([plan2.id]);
    expect(primera.total).toBe(2);
    expect(segunda.items.map((item) => item.id)).toEqual([plan1.id]);
  });

  it('el historial por alumno incluye planes de cualquier autor asignado', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const plan2 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor2Id,
      '2026-02-01',
    );
    await registrarPlan(
      semilla,
      semilla.alumno2Id,
      semilla.profesor2Id,
      '2026-01-01',
    );
    const actor: ActorConPerfil = { tipo: 'profesor', id: semilla.profesor1Id };
    const { listado } = lector();

    const pagina = await listado.listar({
      actor,
      page: 1,
      limit: 10,
      soloPropios: false,
      alumnoId: semilla.alumno1Id,
    });

    expect(pagina.items.map((item) => item.id)).toEqual([plan2.id, plan1.id]);
    expect(pagina.items[0].profesor.id).toBe(semilla.profesor2Id);
    expect(pagina.total).toBe(2);
  });

  it('al reasignar el alumno, el profesor anterior pierde el acceso y el nuevo ve todo el historial', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const plan2 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor2Id,
      '2026-02-01',
    );

    await entorno.orm.em
      .getConnection()
      .execute('update alumno set profesor_asignado_id = ? where id = ?', [
        semilla.profesor2Id,
        semilla.alumno1Id,
      ]);

    const anterior: ActorConPerfil = {
      tipo: 'profesor',
      id: semilla.profesor1Id,
    };
    const nuevo: ActorConPerfil = { tipo: 'profesor', id: semilla.profesor2Id };
    const { listado } = lector();

    const delAnterior = await listado.listar({
      actor: anterior,
      page: 1,
      limit: 10,
      soloPropios: false,
      alumnoId: semilla.alumno1Id,
    });
    expect(delAnterior.items).toHaveLength(0);

    const delNuevo = await listado.listar({
      actor: nuevo,
      page: 1,
      limit: 10,
      soloPropios: false,
      alumnoId: semilla.alumno1Id,
    });
    expect(delNuevo.items.map((item) => item.id).sort()).toEqual(
      [plan1.id, plan2.id].sort(),
    );
    expect(delNuevo.total).toBe(2);
  });

  it('[RN-13] el listado general excluye los planes de otro autor para el mismo alumno', async () => {
    const semilla = await seed();
    const propio = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const ajeno = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor2Id,
      '2026-02-01',
    );
    const actor: ActorConPerfil = { tipo: 'profesor', id: semilla.profesor1Id };
    const { listado } = lector();

    const general = await listado.listar({ actor, page: 1, limit: 10, soloPropios: true });
    expect(general.items.map((item) => item.id)).toEqual([propio.id]);
    expect(general.total).toBe(1);

    const historial = await listado.listar({
      actor,
      page: 1,
      limit: 10,
      soloPropios: false,
      alumnoId: semilla.alumno1Id,
    });
    expect(historial.items.map((item) => item.id)).toEqual([
      ajeno.id,
      propio.id,
    ]);
    expect(historial.total).toBe(2);
  });

  it('findById devuelve el agregado con días y prescripciones', async () => {
    const semilla = await seed();
    const plan1 = await registrarPlan(
      semilla,
      semilla.alumno1Id,
      semilla.profesor1Id,
      '2026-01-01',
    );
    const { repositorio } = lector();

    const detalle = await repositorio.findById(plan1.id);

    expect(detalle?.id).toBe(plan1.id);
    expect(detalle?.diasPlan.getItems()).toHaveLength(1);
    expect(detalle?.prescripcionesSemanales.getItems()).toHaveLength(4);
    expect(detalle?.movilidad.getItems()).toHaveLength(1);
  });
});
