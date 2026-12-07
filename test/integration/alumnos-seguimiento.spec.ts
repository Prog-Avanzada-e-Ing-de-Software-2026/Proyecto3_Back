import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { MikroOrmAlumnosSeguimientoReader } from '../../src/modules/planes/infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const alta = new Date('2026-01-01T10:00:00Z');
let entorno: EntornoPostgres;

interface Semilla {
  profesor1Id: number;
  profesor2Id: number;
  actor1Id: number;
  alumno1Id: number;
  alumno2Id: number;
  alumnoBajaId: number;
  alumnoAjenoId: number;
  objetivoId: number;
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
  const alumnoBajaUsuario = crearUsuario('baja@gym.test');
  const alumnoAjenoUsuario = crearUsuario('ajeno@gym.test');
  em.persist([rol, actor1, actor2, alumno1Usuario, alumno2Usuario, alumnoBajaUsuario, alumnoAjenoUsuario]);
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
  const alumno2 = crearAlumno('Alumno Dos', '201', alumno2Usuario, profesor1);
  const alumnoBaja = crearAlumno('Alumno Baja', '202', alumnoBajaUsuario, profesor1);
  alumnoBaja.activo = false;
  alumnoBaja.deletedAt = alta;
  alumnoBaja.deletedById = actor1.id;
  const alumnoAjeno = crearAlumno('Alumno Ajeno', '203', alumnoAjenoUsuario, profesor2);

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
    alumnoBaja,
    alumnoAjeno,
    objetivo,
    categoria,
    unidad,
    movilidad,
    core,
    fuerza,
  ]);
  await em.flush();

  return {
    profesor1Id: profesor1.id,
    profesor2Id: profesor2.id,
    actor1Id: actor1.id,
    alumno1Id: alumno1.id,
    alumno2Id: alumno2.id,
    alumnoBajaId: alumnoBaja.id,
    alumnoAjenoId: alumnoAjeno.id,
    objetivoId: objetivo.id,
  };
}

async function insertarPlan(
  semilla: Semilla,
  alumnoId: number,
  fechaDesde: string,
  cantidadSemanas = 4,
): Promise<void> {
  const [a, m, d] = fechaDesde.split('-').map(Number);
  const desde = new Date(Date.UTC(a, m - 1, d));
  desde.setUTCDate(desde.getUTCDate() + cantidadSemanas * 7 - 1);
  const fechaHasta = desde.toISOString().slice(0, 10);

  const [fila] = await entorno.orm.em
    .getConnection()
    .execute<{ max: number | null }[]>(
      `select max(numero_plan) as max from plan where alumno_id = ?`,
      [alumnoId],
      'all',
    );
  const numeroPlan = (fila?.max ?? 0) + 1;

  await entorno.orm.em
    .getConnection()
    .execute(
      `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
         alumno_id, profesor_id, objetivo_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fechaDesde,
        fechaHasta,
        numeroPlan,
        alta,
        alumnoId,
        semilla.profesor1Id,
        semilla.objetivoId,
        alta,
      ],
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

describe('MikroOrmAlumnosSeguimientoReader', () => {
  it('[RN-26][RN-35] excluye alumnos dados de baja y no asignados', async () => {
    const semilla = await seed();
    const em = entorno.orm.em.fork();
    const reader = new MikroOrmAlumnosSeguimientoReader(em.getRepository(Plan));

    const filas = await reader.buscar(semilla.profesor1Id, '2026-03-01');

    const ids = filas.map((f) => f.alumnoId);
    expect(ids).not.toContain(semilla.alumnoBajaId);
    expect(ids).not.toContain(semilla.alumnoAjenoId);
  });

  it('[RN-08] LEFT JOIN deja fechaFinVigente null sin plan vigente', async () => {
    const semilla = await seed();
    const em = entorno.orm.em.fork();
    const reader = new MikroOrmAlumnosSeguimientoReader(em.getRepository(Plan));

    const filas = await reader.buscar(semilla.profesor1Id, '2026-03-01');

    const alumno1 = filas.find((f) => f.alumnoId === semilla.alumno1Id);
    expect(alumno1).toBeDefined();
    expect(alumno1!.fechaFinVigente).toBeNull();
  });

  it('[RN-08] LEFT JOIN trae fechaFin con plan vigente', async () => {
    const semilla = await seed();
    await insertarPlan(semilla, semilla.alumno1Id, '2026-02-20');
    const em = entorno.orm.em.fork();
    const reader = new MikroOrmAlumnosSeguimientoReader(em.getRepository(Plan));

    const filas = await reader.buscar(semilla.profesor1Id, '2026-03-01');

    const alumno1 = filas.find((f) => f.alumnoId === semilla.alumno1Id);
    expect(alumno1).toBeDefined();
    expect(alumno1!.fechaFinVigente).toBe('2026-03-19');
  });

  it('[RN-09] MIN(fecha_desde) del próximo plan futuro', async () => {
    const semilla = await seed();
    await insertarPlan(semilla, semilla.alumno1Id, '2026-02-20');
    await insertarPlan(semilla, semilla.alumno1Id, '2026-04-01');
    const em = entorno.orm.em.fork();
    const reader = new MikroOrmAlumnosSeguimientoReader(em.getRepository(Plan));

    const filas = await reader.buscar(semilla.profesor1Id, '2026-03-01');

    const alumno1 = filas.find((f) => f.alumnoId === semilla.alumno1Id);
    expect(alumno1).toBeDefined();
    expect(alumno1!.fechaInicioSiguientePlan).toBe('2026-04-01');
  });

  it('orden estable por nombre e id', async () => {
    const semilla = await seed();
    const em = entorno.orm.em.fork();
    const reader = new MikroOrmAlumnosSeguimientoReader(em.getRepository(Plan));

    const filas = await reader.buscar(semilla.profesor1Id, '2026-03-01');

    expect(filas.map((f) => f.alumnoNombre)).toEqual(['Alumno Dos', 'Alumno Uno']);
  });
});
