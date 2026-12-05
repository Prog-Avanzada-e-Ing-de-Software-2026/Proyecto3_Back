import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FindAlumnoByIdUseCase } from '../../src/modules/alumnos/application/use-cases/find-alumno-by-id.use-case.js';
import { ListAlumnosAsignadosUseCase } from '../../src/modules/alumnos/application/use-cases/list-alumnos-asignados.use-case.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { MikroOrmAlumnosAsignadosReader } from '../../src/modules/alumnos/infrastructure/queries/mikro-orm-alumnos-asignados.reader.js';
import { MikroOrmAlumnoRepository } from '../../src/modules/alumnos/infrastructure/repositories/mikro-orm-alumno.repository.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../src/modules/profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from '../../src/modules/profesores/infrastructure/repositories/mikro-orm-profesor.repository.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const alta = new Date('2026-01-01T10:00:00Z');

let entorno: EntornoPostgres;

interface Semilla {
  profesor1UsuarioId: number;
  profesorInactivoUsuarioId: number;
  alumnoSinProfesorUsuarioId: number;
  alumnoId: number;
  alumnoEliminadoId: number;
}

async function seed(): Promise<Semilla> {
  const em = entorno.orm.em.fork();
  const rolProfesor = Rol.crear({ nombre: 'Profesor' });
  rolProfesor.createdAt = alta;
  const rolAlumno = Rol.crear({ nombre: 'Alumno' });
  rolAlumno.createdAt = alta;

  const usuariosProfesor = ['prof1', 'prof2', 'prof3'].map((nombre) => {
    const usuario = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol: rolProfesor,
    });
    usuario.createdAt = alta;
    return usuario;
  });

  const usuariosAlumno = [
    'sofia',
    'martin',
    'ana',
    'sofia-otro',
    'baja',
    'sin-profesor',
  ].map((nombre) => {
    const usuario = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol: rolAlumno,
    });
    usuario.createdAt = alta;
    return usuario;
  });

  em.persist([rolProfesor, rolAlumno, ...usuariosProfesor, ...usuariosAlumno]);
  await em.flush();

  const crearProfesor = (
    numeroDocumento: string,
    usuario: Usuario,
    activo = true,
  ) => {
    const profesor = Object.assign(new Profesor(), {
      nombre: `Profesor ${numeroDocumento}`,
      fechaNacimiento: '1980-01-01',
      numeroDocumento,
      numeroTelefono: '123',
      fechaIngreso: alta,
      activo,
      usuario,
      createdAt: alta,
    });
    return profesor;
  };
  const profesor1 = crearProfesor('100', usuariosProfesor[0]);
  const profesor2 = crearProfesor('101', usuariosProfesor[1]);
  const profesor3 = crearProfesor('102', usuariosProfesor[2], false);
  profesor3.deletedAt = alta;
  profesor3.deletedById = usuariosProfesor[0].id;
  em.persist([profesor1, profesor2, profesor3]);
  await em.flush();

  const crearAlumno = (
    nombre: string,
    numeroDocumento: string,
    usuario: Usuario,
    profesorAsignado: Profesor | null,
  ) => {
    const alumno = Object.assign(new Alumno(), {
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento,
      numeroTelefono: '456',
      fechaIngreso: alta,
      activo: true,
      profesorAsignado,
      usuario,
      createdAt: alta,
    });
    return alumno;
  };
  const sofia = crearAlumno('Sofía Pérez', '200', usuariosAlumno[0], profesor1);
  const martin = crearAlumno('Martín Gómez', '201', usuariosAlumno[1], profesor1);
  const ana = crearAlumno('Ana Díaz', '202', usuariosAlumno[2], profesor1);
  const sofiaOtro = crearAlumno('Sofía Otro', '203', usuariosAlumno[3], profesor2);
  const baja = crearAlumno('Sofía Baja', '204', usuariosAlumno[4], profesor1);
  baja.activo = false;
  baja.deletedAt = alta;
  baja.deletedById = usuariosProfesor[0].id;
  const sinProfesor = crearAlumno('Sin Profesor', '205', usuariosAlumno[5], null);
  em.persist([sofia, martin, ana, sofiaOtro, baja, sinProfesor]);
  await em.flush();

  return {
    profesor1UsuarioId: usuariosProfesor[0].id,
    profesorInactivoUsuarioId: usuariosProfesor[2].id,
    alumnoSinProfesorUsuarioId: usuariosAlumno[5].id,
    alumnoId: sofia.id,
    alumnoEliminadoId: baja.id,
  };
}

function casos() {
  const em = entorno.orm.em.fork();
  const alumnoRepository = new MikroOrmAlumnoRepository(
    em.getRepository(Alumno),
  );
  const profesorRepository = new MikroOrmProfesorRepository(
    em.getRepository(Profesor),
  );
  const findAlumno = new FindAlumnoByIdUseCase(alumnoRepository);
  const findProfesor = new FindProfesorActivoByUsuarioIdUseCase(
    profesorRepository,
  );
  const reader = new MikroOrmAlumnosAsignadosReader(em.getRepository(Alumno));
  const listar = new ListAlumnosAsignadosUseCase(findProfesor, reader);

  return { em, findAlumno, findProfesor, reader, listar };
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

describe('lecturas de apoyo del alta de plan', () => {
  it('FindAlumnoByIdUseCase devuelve el perfil con el profesor asignado o null', async () => {
    const { findAlumno } = casos();
    const semilla = await seed();

    const encontrado = await findAlumno.execute(semilla.alumnoId);
    expect(encontrado?.profesorAsignado?.id).toBeDefined();

    expect(await findAlumno.execute(999_999)).toBeNull();
    expect(await findAlumno.execute(semilla.alumnoEliminadoId)).toBeNull();
  });

  it('FindProfesorActivoByUsuarioIdUseCase solo devuelve perfiles activos', async () => {
    const { findProfesor } = casos();
    const semilla = await seed();

    expect(await findProfesor.execute(semilla.profesor1UsuarioId)).not.toBeNull();
    expect(await findProfesor.execute(semilla.profesorInactivoUsuarioId)).toBeNull();
    expect(await findProfesor.execute(semilla.alumnoSinProfesorUsuarioId)).toBeNull();
    expect(await findProfesor.execute(999_999)).toBeNull();
  });

  it('[RN-10][RN-35] lista solo los alumnos activos asignados al profesor', async () => {
    const { listar } = casos();
    const semilla = await seed();

    const pagina = await listar.execute(
      { page: 1, limit: 10 },
      semilla.profesor1UsuarioId,
    );

    expect(pagina.items.map((item) => item.nombre)).toEqual([
      'Ana Díaz',
      'Martín Gómez',
      'Sofía Pérez',
    ]);
    expect(pagina.items.every((item) => item.activo)).toBe(true);
    expect(pagina.totalPages).toBe(1);
  });

  it('incluye los alumnos inactivos cuando se solicita', async () => {
    const { listar } = casos();
    const semilla = await seed();

    const pagina = await listar.execute(
      { page: 1, limit: 10, incluirInactivos: 'true' },
      semilla.profesor1UsuarioId,
    );

    expect(pagina.items.map((item) => item.nombre)).toEqual([
      'Ana Díaz',
      'Martín Gómez',
      'Sofía Baja',
      'Sofía Pérez',
    ]);
    expect(
      pagina.items.find((item) => item.nombre === 'Sofía Baja')?.activo,
    ).toBe(false);
  });

  it('busca por coincidencia parcial sin distinguir mayúsculas ni diacríticos', async () => {
    const { listar } = casos();
    const semilla = await seed();

    const pagina = await listar.execute(
      { page: 1, limit: 10, nombre: ' SOFIA ' },
      semilla.profesor1UsuarioId,
    );

    expect(pagina.items.map((item) => item.nombre)).toEqual(['Sofía Pérez']);
  });

  it('devuelve una página vacía cuando no hay coincidencias', async () => {
    const { listar } = casos();
    const semilla = await seed();

    const pagina = await listar.execute(
      { page: 1, limit: 10, nombre: 'zzz' },
      semilla.profesor1UsuarioId,
    );

    expect(pagina).toEqual({ items: [], page: 1, limit: 10, totalPages: 0 });
  });

  it('pagina con orden estable por nombre e identificador', async () => {
    const { listar } = casos();
    const semilla = await seed();

    const primera = await listar.execute(
      { page: 1, limit: 2 },
      semilla.profesor1UsuarioId,
    );
    const segunda = await listar.execute(
      { page: 2, limit: 2 },
      semilla.profesor1UsuarioId,
    );

    expect(primera.items.map((item) => item.nombre)).toEqual([
      'Ana Díaz',
      'Martín Gómez',
    ]);
    expect(primera.totalPages).toBe(2);
    expect(segunda.items.map((item) => item.nombre)).toEqual(['Sofía Pérez']);
  });

  it('[RN-10] responde 403 cuando el actor no tiene perfil de profesor', async () => {
    const { listar } = casos();
    const semilla = await seed();

    await expect(
      listar.execute({ page: 1, limit: 10 }, semilla.alumnoSinProfesorUsuarioId),
    ).rejects.toMatchObject({
      codigo: 'PROFESOR_NO_ACTIVO',
      categoria: 'prohibido',
    });
  });
});
