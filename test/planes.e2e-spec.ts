import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../src/common/application/storage/object-storage.interface.js';
import { GlobalExceptionFilter } from '../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../src/modules/alumnos/domain/entities/alumno.entity.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { NOMBRES_PERMISO, NOMBRES_ROL } from '../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { CatalogoModule } from '../src/modules/catalogo/catalogo.module.js';
import { CategoriaEjercicio } from '../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { PlanesModule } from '../src/modules/planes/planes.module.js';
import { Profesor } from '../src/modules/profesores/domain/entities/profesor.entity.js';
import { ProfesoresModule } from '../src/modules/profesores/profesores.module.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from './support/postgres.js';
import type { EntornoPostgres } from './support/postgres.js';

const CLAVE = '30123456';
const alta = new Date('2026-01-01T10:00:00Z');

const almacenamiento: IObjectStorage = {
  upload: async ({ key }) => key,
  delete: async () => undefined,
  getReadUrl: async (key) => `http://almacenamiento/${key}`,
};

let entorno: EntornoPostgres | undefined;
let app: INestApplication | undefined;
let passwordHash: string;

interface Semilla {
  profesorEmail: string;
  alumnoId: number;
  objetivoId: number;
  movilidad: number[];
  core: number[];
  fuerza: number[];
  alumnoAjenoId: number;
  alumnoBajaId: number;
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
      CatalogoModule,
      AlumnosModule,
      ProfesoresModule,
      PlanesModule,
    ],
    providers: [{ provide: APP_FILTER, useClass: GlobalExceptionFilter }],
  })
    .overrideProvider(OBJECT_STORAGE)
    .useValue(almacenamiento)
    .compile();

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

async function seed(): Promise<Semilla> {
  const em = baseDeDatos().em.fork();
  const permisos = [
    NOMBRES_PERMISO.PLAN_CREAR,
    NOMBRES_PERMISO.ALUMNO_CONSULTAR,
    NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR,
  ].map((nombre) => Object.assign(Permiso.crear({ nombre }), { createdAt: alta }));
  const rolProfesor = Rol.crear({
    nombre: NOMBRES_ROL.PROFESOR,
    permisos,
  });
  rolProfesor.createdAt = alta;
  const rolAlumno = Rol.crear({ nombre: NOMBRES_ROL.ALUMNO });
  rolAlumno.createdAt = alta;

  const crearUsuario = (email: string, rol: Rol) => {
    const usuario = Usuario.crear({ email, passwordHash, rol });
    usuario.createdAt = alta;
    return usuario;
  };
  const usuarioProfesor = crearUsuario('profesor@gym.test', rolProfesor);
  const usuarioProfesor2 = crearUsuario('profesor2@gym.test', rolProfesor);
  const usuarioAlumno = crearUsuario('alumno@gym.test', rolAlumno);
  const usuarioAlumno2 = crearUsuario('alumno2@gym.test', rolAlumno);
  const usuarioBaja = crearUsuario('baja@gym.test', rolAlumno);

  em.persist([
    ...permisos,
    rolProfesor,
    rolAlumno,
    usuarioProfesor,
    usuarioProfesor2,
    usuarioAlumno,
    usuarioAlumno2,
    usuarioBaja,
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
  const profesor1 = crearProfesor('100', usuarioProfesor);
  const profesor2 = crearProfesor('101', usuarioProfesor2);

  const crearAlumno = (
    nombre: string,
    documento: string,
    usuario: Usuario,
    profesorAsignado: Profesor,
  ) =>
    Object.assign(new Alumno(), {
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento: documento,
      numeroTelefono: '456',
      fechaIngreso: alta,
      profesorAsignado,
      usuario,
      createdAt: alta,
    });
  const alumno = crearAlumno('Alumno Uno', '200', usuarioAlumno, profesor1);
  const alumnoAjeno = crearAlumno('Alumno Dos', '201', usuarioAlumno2, profesor2);
  const alumnoBaja = crearAlumno('Alumno Baja', '202', usuarioBaja, profesor1);
  alumnoBaja.activo = false;
  alumnoBaja.deletedAt = alta;
  alumnoBaja.deletedById = usuarioProfesor.id;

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
    alumno,
    alumnoAjeno,
    alumnoBaja,
    objetivo,
    categoria,
    unidad,
    movilidad,
    core,
    fuerza,
  ]);
  await em.flush();

  return {
    profesorEmail: usuarioProfesor.email,
    alumnoId: alumno.id,
    objetivoId: objetivo.id,
    movilidad: [movilidad.id],
    core: [core.id],
    fuerza: [fuerza.id],
    alumnoAjenoId: alumnoAjeno.id,
    alumnoBajaId: alumnoBaja.id,
  };
}

function cuerpo(semilla: Semilla, overrides: Record<string, unknown> = {}) {
  return {
    fechaDesde: '2026-01-05',
    cantidadSemanas: 4,
    alumnoId: semilla.alumnoId,
    objetivoId: semilla.objetivoId,
    comentario: '  plan base  ',
    movilidad: semilla.movilidad,
    core: semilla.core,
    dias: [{ fuerza: semilla.fuerza }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    ...overrides,
  };
}

async function sesionDe(email: string) {
  const sesion = servidor();
  await sesion
    .post('/api/auth/login')
    .send({ email, password: CLAVE })
    .expect(200);
  return sesion;
}

describe('POST /api/planes', () => {
  it('registra el plan y responde 201 con número, fecha y profesor', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla))
      .expect(201);

    expect(respuesta.body).toMatchObject({
      numeroPlan: 1,
      fechaDesde: '2026-01-05',
      fechaHasta: '2026-02-01',
      cantidadSemanas: 4,
      comentario: 'plan base',
      alumno: { id: semilla.alumnoId, nombre: 'Alumno Uno' },
      profesor: { id: expect.any(Number), nombre: 'Profesor 100' },
      objetivo: { id: semilla.objetivoId, nombre: 'Fuerza' },
    });
    expect(respuesta.body.id).toEqual(expect.any(Number));
    expect(respuesta.body.movilidad[0]).toMatchObject({
      id: semilla.movilidad[0],
      foto: null,
    });
  });

  it('rechaza con 400 el número de plan enviado por el cliente', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { numeroPlan: 1 }))
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'numeroPlan' }),
      ]),
    );
  });

  it('rechaza con 400 una duración fuera de rango', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { cantidadSemanas: 3 }))
      .expect(400);
  });

  it('responde 401 sin sesión', async () => {
    const semilla = await seed();

    await request(app!.getHttpServer())
      .post('/api/planes')
      .send(cuerpo(semilla))
      .expect(401);
  });

  it('responde 403 cuando la sesión no tiene plan:crear', async () => {
    const semilla = await seed();
    const sesion = await sesionDe('alumno@gym.test');

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla))
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('responde 403 cuando el alumno pertenece a otro profesor', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { alumnoId: semilla.alumnoAjenoId }))
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('responde 409 cuando el alumno está dado de baja', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { alumnoId: semilla.alumnoBajaId }))
      .expect(409);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ACTIVO');
  });

  it('responde 409 cuando el período se solapa con otro plan vigente', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    await sesion.post('/api/planes').send(cuerpo(semilla)).expect(201);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { fechaDesde: '2026-01-20' }))
      .expect(409);

    expect(respuesta.body.code).toBe('PLAN_SOLAPADO');
  });
});
