import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import {
  NOMBRES_PERMISO,
  NOMBRES_ROL,
} from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ProfesoresModule } from '../../src/modules/profesores/profesores.module.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const CLAVE = '30123456';
const alta = new Date('2026-01-01T10:00:00Z');

let entorno: EntornoPostgres | undefined;
let app: INestApplication | undefined;
let passwordHash: string;

interface Semilla {
  profesorEmail: string;
  profesorInactivoEmail: string;
  sinPermisoEmail: string;
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
  passwordHash = await new Argon2PasswordHasher().hash(CLAVE);

  const modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(entorno.container, { allowGlobalContext: false }),
      ),
      AuthModule,
      ProfesoresModule,
      AlumnosModule,
    ],
    providers: [{ provide: APP_FILTER, useClass: GlobalExceptionFilter }],
  }).compile();

  app = modulo.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(crearValidationPipe());
  app.setGlobalPrefix('api');
  await app.init();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(baseDeDatos());
});

afterAll(async () => {
  try {
    await app?.close();
  } finally {
    if (entorno) await cerrarPostgres(entorno);
  }
});

function baseDeDatos(): EntornoPostgres['orm'] {
  if (!entorno) throw new Error('PostgreSQL no está inicializado');
  return entorno.orm;
}

function servidor() {
  if (!app) throw new Error('La aplicación no está inicializada');
  return request.agent(app.getHttpServer());
}

async function sesionDe(email: string) {
  const sesion = servidor();
  await sesion
    .post('/api/auth/login')
    .send({ email, password: CLAVE })
    .expect(200);
  return sesion;
}

async function seed(): Promise<Semilla> {
  const em = baseDeDatos().em.fork();
  const permisoConsultar = Object.assign(
    Permiso.crear({ nombre: NOMBRES_PERMISO.ALUMNO_CONSULTAR }),
    { createdAt: alta },
  );
  const rolProfesor = Rol.crear({
    nombre: NOMBRES_ROL.PROFESOR,
    permisos: [permisoConsultar],
  });
  rolProfesor.createdAt = alta;
  const rolAlumno = Rol.crear({ nombre: NOMBRES_ROL.ALUMNO });
  rolAlumno.createdAt = alta;
  const rolSinPermiso = Rol.crear({ nombre: 'SinPermiso' });
  rolSinPermiso.createdAt = alta;

  const crearUsuario = (email: string, rol: Rol) => {
    const usuario = Usuario.crear({ email, passwordHash, rol });
    usuario.createdAt = alta;
    return usuario;
  };
  const usuarioProfesor = crearUsuario('profesor@gym.test', rolProfesor);
  const usuarioProfesorInactivo = crearUsuario(
    'profesorinactivo@gym.test',
    rolProfesor,
  );
  const usuarioOtro = crearUsuario('otro@gym.test', rolProfesor);
  const usuarioSinPermiso = crearUsuario('sinpermiso@gym.test', rolSinPermiso);
  const usuariosAlumnos = [
    'sofia@gym.test',
    'martin@gym.test',
    'sofiabaja@gym.test',
    'ajeno@gym.test',
    'sinprofesor@gym.test',
  ].map((email) => crearUsuario(email, rolAlumno));

  em.persist([
    permisoConsultar,
    rolProfesor,
    rolAlumno,
    rolSinPermiso,
    usuarioProfesor,
    usuarioProfesorInactivo,
    usuarioOtro,
    usuarioSinPermiso,
    ...usuariosAlumnos,
  ]);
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
  const profesor = crearProfesor('100', usuarioProfesor);
  const profesorInactivo = crearProfesor('101', usuarioProfesorInactivo);
  profesorInactivo.activo = false;
  profesorInactivo.deletedAt = alta;
  profesorInactivo.deletedById = usuarioProfesor.id;
  const otroProfesor = crearProfesor('102', usuarioOtro);

  const crearAlumno = (
    nombre: string,
    documento: string,
    usuario: Usuario,
    profesorAsignado: Profesor | null,
    observaciones: string | null = null,
  ) =>
    Object.assign(new Alumno(), {
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento: documento,
      numeroTelefono: '456',
      fechaIngreso: alta,
      observaciones,
      profesorAsignado,
      usuario,
      createdAt: alta,
    });
  const sofia = crearAlumno(
    'Sofía Pérez',
    '200',
    usuariosAlumnos[0]!,
    profesor,
  );
  const martin = crearAlumno(
    'Martín Gómez',
    '201',
    usuariosAlumnos[1]!,
    profesor,
    'Foco en fuerza',
  );
  const sofiaBaja = crearAlumno(
    'Sofía Baja',
    '202',
    usuariosAlumnos[2]!,
    profesor,
  );
  sofiaBaja.activo = false;
  sofiaBaja.deletedAt = alta;
  sofiaBaja.deletedById = usuarioProfesor.id;
  const ajeno = crearAlumno(
    'Alumno Ajeno',
    '203',
    usuariosAlumnos[3]!,
    otroProfesor,
  );
  const sinProfesor = crearAlumno(
    'Alumno Sin Profesor',
    '204',
    usuariosAlumnos[4]!,
    null,
  );

  em.persist([
    profesor,
    profesorInactivo,
    otroProfesor,
    sofia,
    martin,
    sofiaBaja,
    ajeno,
    sinProfesor,
  ]);
  await em.flush();

  return {
    profesorEmail: usuarioProfesor.email,
    profesorInactivoEmail: usuarioProfesorInactivo.email,
    sinPermisoEmail: usuarioSinPermiso.email,
  };
}

describe('GET /api/alumnos/asignados', () => {
  it('[ALUM-CONSULTA-01] [HU-22] lista solo los alumnos activos asignados al profesor', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion.get('/api/alumnos/asignados').expect(200);

    expect(respuesta.body).toMatchObject({
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    expect(respuesta.body.items).toEqual([
      {
        id: expect.any(Number),
        nombre: 'Martín Gómez',
        observaciones: 'Foco en fuerza',
        activo: true,
      },
      {
        id: expect.any(Number),
        nombre: 'Sofía Pérez',
        observaciones: null,
        activo: true,
      },
    ]);
  });

  it('[ALUM-CONSULTA-02] [HU-22] incluye los alumnos inactivos cuando se solicita', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .get('/api/alumnos/asignados?incluirInactivos=true')
      .expect(200);

    expect(
      respuesta.body.items.map((item: { nombre: string }) => item.nombre),
    ).toEqual(['Martín Gómez', 'Sofía Baja', 'Sofía Pérez']);
    expect(
      respuesta.body.items.find(
        (item: { nombre: string }) => item.nombre === 'Sofía Baja',
      ),
    ).toMatchObject({ activo: false });
  });

  it('[ALUM-CONSULTA-03] [HU-22] busca por nombre sin distinguir mayúsculas ni acentos', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .get('/api/alumnos/asignados?nombre=SOFIA')
      .expect(200);

    expect(
      respuesta.body.items.map((item: { nombre: string }) => item.nombre),
    ).toEqual(['Sofía Pérez']);
  });

  it('[ALUM-CONSULTA-03] [HU-22] devuelve una página vacía cuando no hay coincidencias', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .get('/api/alumnos/asignados?nombre=zzz')
      .expect(200);

    expect(respuesta.body).toEqual({
      items: [],
      page: 1,
      limit: 10,
      totalPages: 0,
    });
  });

  it('[ALUM-CONSULTA-01] [HU-22] responde 401 sin sesión', async () => {
    await seed();

    await request(app!.getHttpServer())
      .get('/api/alumnos/asignados')
      .expect(401);
  });

  it('[ALUM-CONSULTA-01] [HU-22] responde 403 sin alumno:consultar', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sesion.get('/api/alumnos/asignados').expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('[ALUM-CONSULTA-01] [HU-22] responde 403 sin un perfil de profesor activo', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorInactivoEmail);

    const respuesta = await sesion.get('/api/alumnos/asignados').expect(403);

    expect(respuesta.body.code).toBe('PROFESOR_NO_ACTIVO');
  });
});
