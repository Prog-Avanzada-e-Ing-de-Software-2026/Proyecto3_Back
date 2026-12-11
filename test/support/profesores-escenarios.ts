import type { INestApplication } from '@nestjs/common';
import type { EntityManager } from '@mikro-orm/postgresql';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ALTA, iniciarAplicacionDeBaja } from './baja-escenarios.js';
import type { EntornoPostgres } from './postgres.js';
import { cerrarPostgres, iniciarPostgres, vaciarTablas } from './postgres.js';

export function usarAplicacionProfesores() {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  beforeAll(async () => {
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9000');
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'pruebas');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'pruebas');
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'pruebas-profesores');
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    app = await iniciarAplicacionDeBaja(entorno);
  }, 180_000);

  beforeEach(async () => {
    await vaciarTablas(entorno.orm);
  });

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      if (entorno) await cerrarPostgres(entorno);
      vi.unstubAllEnvs();
    }
  });

  return {
    cliente: () => request(app.getHttpServer()),
    lector: () => entorno.orm.em.fork(),
    aplicacion: () => app,
  };
}

export function crearFixturesProfesores(
  em: EntityManager,
  permisoAdmin: string | readonly string[],
) {
  const nombresPermiso =
    typeof permisoAdmin === 'string' ? [permisoAdmin] : permisoAdmin;
  const rolAdmin = em.create(Rol, {
    nombre: 'Administrador',
    permisos: nombresPermiso.map((nombre) =>
      em.create(Permiso, { nombre, createdAt: ALTA }),
    ),
    createdAt: ALTA,
  });
  const rolProfesor = em.create(Rol, { nombre: 'Profesor', createdAt: ALTA });
  const rolAlumno = em.create(Rol, { nombre: 'Alumno', createdAt: ALTA });

  function cuenta(email: string, rol: Rol) {
    const usuario = Usuario.crear({ email, rol, passwordHash: 'hash-fixture' });
    usuario.createdAt = ALTA;
    em.persist(usuario);
    return usuario;
  }

  function datos(nombre: string, numeroDocumento: string) {
    return {
      nombre,
      numeroDocumento,
      numeroTelefono: '3534123456',
      fechaNacimiento: '1985-03-15',
      fechaIngreso: ALTA,
      createdAt: ALTA,
    };
  }

  return {
    admin: cuenta('admin@gym.test', rolAdmin),
    profesor(
      nombre: string,
      numeroDocumento: string,
      email = `profesor-${numeroDocumento}@gym.test`,
    ) {
      const profesor = Profesor.crear({
        ...datos(nombre, numeroDocumento),
        usuario: cuenta(email, rolProfesor),
      });
      profesor.createdAt = ALTA;
      em.persist(profesor);
      return profesor;
    },
    alumno(
      nombre: string,
      numeroDocumento: string,
      profesorAsignado: Profesor | null = null,
      email = `alumno-${numeroDocumento}@gym.test`,
    ) {
      const alumno = Alumno.crear({
        ...datos(nombre, numeroDocumento),
        usuario: cuenta(email, rolAlumno),
        profesorAsignado,
      });
      alumno.createdAt = ALTA;
      em.persist(alumno);
      return alumno;
    },
  };
}
