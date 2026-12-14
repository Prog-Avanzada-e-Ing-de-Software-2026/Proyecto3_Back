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
} from '../../src/common/application/storage/object-storage.interface.js';
import { fechaHoyArgentina } from '../../src/common/application/tiempo/fecha-hoy-argentina.js';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { NOMBRES_PERMISO, NOMBRES_ROL } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { CatalogoModule } from '../../src/modules/catalogo/catalogo.module.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { rangoSemanaProxima } from '../../src/modules/planes/domain/services/semana-proxima.js';
import { PlanesModule } from '../../src/modules/planes/planes.module.js';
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
  profesor2Email: string;
  profesorInactivoEmail: string;
  profesorId: number;
  profesorUsuarioId: number;
  alumnoEmail: string;
  alumnoId: number;
  objetivoId: number;
  movilidad: number[];
  core: number[];
  fuerza: number[];
  alumnoAjenoEmail: string;
  alumnoAjenoId: number;
  alumnoBajaId: number;
  alumnoSinProfesorEmail: string;
  alumnoSinProfesorId: number;
  sinPermisoEmail: string;
  objetivoBajaId: number;
  ejercicioBajaId: number;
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
    NOMBRES_PERMISO.PLAN_CONSULTAR,
    NOMBRES_PERMISO.PLAN_EDITAR,
    NOMBRES_PERMISO.PLAN_ELIMINAR,
    NOMBRES_PERMISO.ALUMNO_CONSULTAR,
    NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR,
  ].map((nombre) => Object.assign(Permiso.crear({ nombre }), { createdAt: alta }));
  const permisoConsultar = permisos.find(
    (permiso) => permiso.nombre === NOMBRES_PERMISO.PLAN_CONSULTAR,
  )!;
  const rolProfesor = Rol.crear({
    nombre: NOMBRES_ROL.PROFESOR,
    permisos,
  });
  rolProfesor.createdAt = alta;
  const rolAlumno = Rol.crear({
    nombre: NOMBRES_ROL.ALUMNO,
    permisos: [permisoConsultar],
  });
  rolAlumno.createdAt = alta;
  const rolSinPermiso = Rol.crear({ nombre: 'SinPermiso' });
  rolSinPermiso.createdAt = alta;

  const crearUsuario = (email: string, rol: Rol) => {
    const usuario = Usuario.crear({ email, passwordHash, rol });
    usuario.createdAt = alta;
    return usuario;
  };
  const usuarioProfesor = crearUsuario('profesor@gym.test', rolProfesor);
  const usuarioProfesor2 = crearUsuario('profesor2@gym.test', rolProfesor);
  const usuarioProfesorInactivo = crearUsuario(
    'profesorinactivo@gym.test',
    rolProfesor,
  );
  const usuarioAlumno = crearUsuario('alumno@gym.test', rolAlumno);
  const usuarioAlumno2 = crearUsuario('alumno2@gym.test', rolAlumno);
  const usuarioBaja = crearUsuario('baja@gym.test', rolAlumno);
  const usuarioSinProfesor = crearUsuario('sinprofesor@gym.test', rolAlumno);
  const usuarioSinPermiso = crearUsuario('sinpermiso@gym.test', rolSinPermiso);

  em.persist([
    ...permisos,
    rolProfesor,
    rolAlumno,
    rolSinPermiso,
    usuarioProfesor,
    usuarioProfesor2,
    usuarioProfesorInactivo,
    usuarioAlumno,
    usuarioAlumno2,
    usuarioBaja,
    usuarioSinProfesor,
    usuarioSinPermiso,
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
  const profesorInactivo = crearProfesor('102', usuarioProfesorInactivo);
  profesorInactivo.activo = false;
  profesorInactivo.deletedAt = alta;
  profesorInactivo.deletedById = usuarioProfesor.id;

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
  const alumnoSinProfesor = Object.assign(new Alumno(), {
    nombre: 'Alumno Sin Profesor',
    fechaNacimiento: '2000-01-01',
    numeroDocumento: '203',
    numeroTelefono: '456',
    fechaIngreso: alta,
    profesorAsignado: null,
    usuario: usuarioSinProfesor,
    createdAt: alta,
  });

  const objetivo = Object.assign(new ObjetivoPlan(), {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const objetivoBaja = Object.assign(new ObjetivoPlan(), {
    nombre: 'Objetivo de baja',
    createdAt: alta,
    deletedAt: alta,
    deletedById: usuarioProfesor.id,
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
  const movilidad = Object.assign(crearEjercicio('Movilidad'), {
    foto: 'movilidad-clave',
  });
  const core = crearEjercicio('Core');
  const fuerza = crearEjercicio('Sentadilla');
  const ejercicioBaja = Object.assign(crearEjercicio('Ejercicio de baja'), {
    deletedAt: alta,
    deletedById: usuarioProfesor.id,
  });

  em.persist([
    profesor1,
    profesor2,
    profesorInactivo,
    alumno,
    alumnoAjeno,
    alumnoBaja,
    alumnoSinProfesor,
    objetivo,
    objetivoBaja,
    categoria,
    unidad,
    movilidad,
    core,
    fuerza,
    ejercicioBaja,
  ]);
  await em.flush();

  return {
    profesorEmail: usuarioProfesor.email,
    profesor2Email: usuarioProfesor2.email,
    profesorInactivoEmail: usuarioProfesorInactivo.email,
    profesorId: profesor1.id,
    profesorUsuarioId: usuarioProfesor.id,
    alumnoEmail: usuarioAlumno.email,
    alumnoId: alumno.id,
    objetivoId: objetivo.id,
    movilidad: [movilidad.id],
    core: [core.id],
    fuerza: [fuerza.id],
    alumnoAjenoEmail: usuarioAlumno2.email,
    alumnoAjenoId: alumnoAjeno.id,
    alumnoBajaId: alumnoBaja.id,
    alumnoSinProfesorEmail: usuarioSinProfesor.email,
    alumnoSinProfesorId: alumnoSinProfesor.id,
    sinPermisoEmail: usuarioSinPermiso.email,
    objetivoBajaId: objetivoBaja.id,
    ejercicioBajaId: ejercicioBaja.id,
  };
}

function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(anio, mes - 1, dia));
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

function prescripciones(cantidad: number) {
  return Array.from({ length: cantidad }, () => ({
    series: 3,
    cantidadObjetivo: 10,
    rir: 2,
    segundosDeDescanso: 90,
  }));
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

function cuerpoSinAlumno(
  semilla: Semilla,
  overrides: Record<string, unknown> = {},
) {
  const body = { ...cuerpo(semilla, overrides) } as Record<string, unknown>;
  delete body.alumnoId;
  return body;
}

async function sesionDe(email: string) {
  const sesion = servidor();
  await sesion
    .post('/api/auth/login')
    .send({ email, password: CLAVE })
    .expect(200);
  return sesion;
}

function fechaVigente(): string {
  return sumarDias(fechaHoyArgentina(), -7);
}

async function crearPlanVigente(
  sesion: ReturnType<typeof servidor>,
  semilla: Semilla,
  overrides: Record<string, unknown> = {},
) {
  const respuesta = await sesion
    .post('/api/planes')
    .send(cuerpo(semilla, { fechaDesde: fechaVigente(), ...overrides }))
    .expect(201);
  return respuesta.body;
}

async function insertarPlanDelAlumnoSinProfesor(semilla: Semilla) {
  const hoy = fechaHoyArgentina();
  const [fila] = await baseDeDatos().em
    .getConnection()
    .execute<{ id: number }[]>(
      `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
         alumno_id, profesor_id, objetivo_id, created_at)
       values (?, ?, 1, ?, ?, ?, ?, ?) returning id`,
      [
        sumarDias(hoy, -7),
        sumarDias(hoy, 20),
        alta,
        semilla.alumnoSinProfesorId,
        semilla.profesorId,
        semilla.objetivoId,
        alta,
      ],
    );
  return fila.id;
}

describe('POST /api/planes', () => {
  it('[PLAN-REG-01] [HU-1] registra el plan y responde 201 con número, fecha y profesor', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla))
      .expect(201);

    expect(respuesta.body).toMatchObject({
      numeroPlan: 1,
      fechaRegistro: expect.any(String),
      fechaDesde: '2026-01-05',
      fechaHasta: '2026-02-01',
      comentario: 'plan base',
      alumno: { id: semilla.alumnoId, nombre: 'Alumno Uno' },
      profesorId: expect.any(Number),
      objetivo: { id: semilla.objetivoId, nombre: 'Fuerza' },
    });
    expect(Number.isNaN(Date.parse(respuesta.body.fechaRegistro))).toBe(false);
    expect(respuesta.body.id).toEqual(expect.any(Number));
    expect(respuesta.body.movilidad[0]).toMatchObject({
      ejercicioId: semilla.movilidad[0],
      foto: 'http://almacenamiento/movilidad-clave',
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

  it('[PLAN-REG-05] [HU-1] responde 403 cuando el alumno pertenece a otro profesor', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { alumnoId: semilla.alumnoAjenoId }))
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-REG-04] [HU-1] responde 409 cuando el alumno está dado de baja', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { alumnoId: semilla.alumnoBajaId }))
      .expect(409);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ACTIVO');
  });

  it('[PLAN-REG-10] [HU-1] responde 409 cuando el período se solapa con otro plan vigente', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    await sesion.post('/api/planes').send(cuerpo(semilla)).expect(201);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { fechaDesde: '2026-01-20' }))
      .expect(409);

    expect(respuesta.body.code).toBe('PLAN_SOLAPADO');
  });

  it('[PLAN-REG-02] [HU-1] responde 403 cuando la sesión tiene plan:crear pero no un perfil de profesor activo', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorInactivoEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla))
      .expect(403);

    expect(respuesta.body.code).toBe('PROFESOR_NO_ACTIVO');
  });

  it('[PLAN-REG-06] [HU-1] responde 400 cuando el objetivo no existe', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { objetivoId: 999_999 }))
      .expect(400);

    expect(respuesta.body.code).toBe('OBJETIVO_NO_DISPONIBLE');
  });

  it('[PLAN-REG-06] [HU-1] responde 400 cuando el objetivo está dado de baja', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { objetivoId: semilla.objetivoBajaId }))
      .expect(400);

    expect(respuesta.body.code).toBe('OBJETIVO_NO_DISPONIBLE');
  });

  it('[PLAN-REG-07] [HU-1] responde 400 cuando un ejercicio no existe', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { movilidad: [999_999] }))
      .expect(400);

    expect(respuesta.body.code).toBe('EJERCICIO_NO_DISPONIBLE');
  });

  it('[PLAN-REG-07] [HU-1] responde 400 cuando un ejercicio está dado de baja', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { movilidad: [semilla.ejercicioBajaId] }))
      .expect(400);

    expect(respuesta.body.code).toBe('EJERCICIO_NO_DISPONIBLE');
  });

  it('[PLAN-REG-09] [HU-1] responde 400 con menos prescripciones que semanas', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { prescripcionesSemanales: prescripciones(3) }))
      .expect(400);

    expect(respuesta.body.code).toBe('PRESCRIPCIONES_INCOMPLETAS');
  });

  it('[PLAN-REG-09] [HU-1] responde 400 con más prescripciones que semanas', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);

    const respuesta = await sesion
      .post('/api/planes')
      .send(cuerpo(semilla, { prescripcionesSemanales: prescripciones(5) }))
      .expect(400);

    expect(respuesta.body.code).toBe('PRESCRIPCIONES_INCOMPLETAS');
  });

  const prescripcionesConDefecto: [string, Record<string, unknown>, string][] =
    [
      ['series en 0', { series: 0 }, 'prescripcionesSemanales.0.series'],
      ['sin rir', { rir: undefined }, 'prescripcionesSemanales.0.rir'],
      [
        'sin segundos de descanso',
        { segundosDeDescanso: undefined },
        'prescripcionesSemanales.0.segundosDeDescanso',
      ],
      [
        'descanso negativo',
        { segundosDeDescanso: -1 },
        'prescripcionesSemanales.0.segundosDeDescanso',
      ],
    ];

  it.each(prescripcionesConDefecto)(
    '[PLAN-REG-09] [HU-1] responde 400 con una prescripción con %s',
    async (_caso, defecto, campo) => {
      const semilla = await seed();
      const sesion = await sesionDe(semilla.profesorEmail);
      const prescripcionesSemanales = [
        {
          series: 3,
          cantidadObjetivo: 10,
          rir: 2,
          segundosDeDescanso: 90,
          ...defecto,
        },
        ...prescripciones(3),
      ];

      const respuesta = await sesion
        .post('/api/planes')
        .send(cuerpo(semilla, { prescripcionesSemanales }))
        .expect(400);

      expect(
        respuesta.body.errores.map((error: { campo: string }) => error.campo),
      ).toContain(campo);
    },
  );

  it.each([
    'movilidad y core',
    'movilidad y fuerza del día',
    'core y fuerza del día',
    'el mismo ejercicio dos veces en la fuerza',
  ])(
    '[PLAN-REG-12] [HU-1] responde 400 con un ejercicio repetido en %s',
    async (caso) => {
      const semilla = await seed();
      const sesion = await sesionDe(semilla.profesorEmail);
      const fuerza = semilla.fuerza[0]!;
      const overrides: Record<string, unknown> =
        caso === 'movilidad y core'
          ? { movilidad: [fuerza], core: [fuerza] }
          : caso === 'movilidad y fuerza del día'
            ? { movilidad: [fuerza] }
            : caso === 'core y fuerza del día'
              ? { core: [fuerza] }
              : { dias: [{ fuerza: [fuerza, fuerza] }] };

      const respuesta = await sesion
        .post('/api/planes')
        .send(cuerpo(semilla, overrides))
        .expect(400);

      expect(respuesta.body.code).toBe('EJERCICIO_REPETIDO_EN_DIA');
    },
  );

  it('[PLAN-REG-12] [HU-1] acepta el mismo ejercicio en días distintos', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorEmail);
    const fuerza = semilla.fuerza[0]!;

    const respuesta = await sesion
      .post('/api/planes')
      .send(
        cuerpo(semilla, {
          dias: [{ fuerza: [fuerza] }, { fuerza: [fuerza] }],
        }),
      )
      .expect(201);

    expect(respuesta.body.dias).toHaveLength(2);
  });
});

describe('GET /api/planes/vigente/:alumnoId', () => {
  it('[PLAN-CONSULTA-01] [HU-3] responde 200 al alumno titular con estructura ordenada y fotos', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    await crearPlanVigente(profesor, semilla);
    const alumno = await sesionDe(semilla.alumnoEmail);

    const respuesta = await alumno
      .get(`/api/planes/vigente/${semilla.alumnoId}`)
      .expect(200);

    expect(respuesta.body).toMatchObject({
      numeroPlan: 1,
      fechaRegistro: expect.any(String),
      fechaDesde: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      fechaHasta: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      comentario: 'plan base',
      alumno: { id: semilla.alumnoId, nombre: 'Alumno Uno' },
      objetivo: { id: semilla.objetivoId, nombre: 'Fuerza' },
      profesorId: expect.any(Number),
    });
    expect(respuesta.body.fechaHasta).toBe(
      sumarDias(respuesta.body.fechaDesde, 27),
    );
    expect(respuesta.body.movilidad[0]).toMatchObject({
      ejercicioId: semilla.movilidad[0],
      foto: 'http://almacenamiento/movilidad-clave',
    });
    expect(respuesta.body.core[0].foto).toBeNull();
    expect(respuesta.body.dias.map((dia: { orden: number }) => dia.orden)).toEqual([
      1,
    ]);
    expect(
      respuesta.body.prescripcionesSemanales.map(
        (prescripcion: { nroSemana: number }) => prescripcion.nroSemana,
      ),
    ).toEqual([1, 2, 3, 4]);
  });

  it('[PLAN-CONSULTA-02] [HU-3] responde 200 al profesor asignado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    await crearPlanVigente(profesor, semilla);

    await profesor
      .get(`/api/planes/vigente/${semilla.alumnoId}`)
      .expect(200);
  });

  it('[PLAN-CONSULTA-05] [HU-3] [RN-28] responde 200 al alumno sin profesor asignado', async () => {
    const semilla = await seed();
    await insertarPlanDelAlumnoSinProfesor(semilla);
    const alumno = await sesionDe(semilla.alumnoSinProfesorEmail);

    await alumno
      .get(`/api/planes/vigente/${semilla.alumnoSinProfesorId}`)
      .expect(200);
  });

  it('[PLAN-CONSULTA-05] [HU-3] responde 403 cuando el alumno consulta el plan de otro', async () => {
    const semilla = await seed();
    const alumno = await sesionDe(semilla.alumnoEmail);

    const respuesta = await alumno
      .get(`/api/planes/vigente/${semilla.alumnoAjenoId}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_AJENO');
  });

  it('[PLAN-CONSULTA-05] [HU-3] responde 403 cuando el profesor consulta un alumno no asignado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get(`/api/planes/vigente/${semilla.alumnoAjenoId}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-CONSULTA-05] [HU-3] responde 403 cuando la sesión no tiene plan:consultar', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sesion
      .get(`/api/planes/vigente/${semilla.alumnoId}`)
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('[PLAN-CONSULTA-05] [HU-3] responde 401 sin sesión', async () => {
    const semilla = await seed();

    await request(app!.getHttpServer())
      .get(`/api/planes/vigente/${semilla.alumnoId}`)
      .expect(401);
  });

  it('[PLAN-CONSULTA-03] [HU-3] responde 404 cuando el alumno no tiene plan vigente', async () => {
    const semilla = await seed();
    const alumno = await sesionDe(semilla.alumnoEmail);

    const respuesta = await alumno
      .get(`/api/planes/vigente/${semilla.alumnoId}`)
      .expect(404);

    expect(respuesta.body.code).toBe('PLAN_VIGENTE_NO_ENCONTRADO');
  });

  it('responde 404 cuando el alumno no existe', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get('/api/planes/vigente/999999')
      .expect(404);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ENCONTRADO');
  });

  it('[PLAN-CONSULTA-04] [HU-3] permite al profesor consultar el vigente de un alumno dado de baja', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get(`/api/planes/vigente/${semilla.alumnoBajaId}`)
      .expect(404);

    expect(respuesta.body.code).toBe('PLAN_VIGENTE_NO_ENCONTRADO');
  });
});

describe('GET /api/planes', () => {
  it('[PLAN-HIST-04] [HU-4] responde 200 al profesor con sus planes', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor.get('/api/planes').expect(200);

    expect(respuesta.body).toMatchObject({
      page: 1,
      limit: 10,
      totalPages: 1,
      items: [
        expect.objectContaining({
          id: plan.id,
          numeroPlan: 1,
          alumno: { id: semilla.alumnoId, nombre: 'Alumno Uno' },
          objetivo: { id: semilla.objetivoId, nombre: 'Fuerza' },
          cantidadSemanas: 4,
          cantidadDias: 1,
        }),
      ],
    });
  });

  it('[PLAN-HIST-04] [HU-4] responde 200 al alumno con sus propios planes', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const alumno = await sesionDe(semilla.alumnoEmail);

    const respuesta = await alumno.get('/api/planes').expect(200);

    expect(respuesta.body.items.map((item: { id: number }) => item.id)).toEqual([
      plan.id,
    ]);
  });

  it('[PLAN-HIST-04] [HU-4] responde 401 sin sesión', async () => {
    await seed();

    await request(app!.getHttpServer()).get('/api/planes').expect(401);
  });

  it('[PLAN-HIST-04] [HU-4] responde 403 sin plan:consultar', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sesion.get('/api/planes').expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('responde 400 con paginación inválida', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    await profesor.get('/api/planes?page=0').expect(400);
  });

  it('[PLAN-HIST-01] [HU-4] filtra el historial de un alumno asignado con autor y situación', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .get(`/api/planes?alumnoId=${semilla.alumnoId}`)
      .expect(200);

    expect(respuesta.body.items).toHaveLength(1);
    expect(respuesta.body.items[0]).toMatchObject({
      id: plan.id,
      profesor: { id: semilla.profesorId },
      situacion: 'vigente',
    });
  });

  it('[PLAN-HIST-08] [HU-4] [RN-08] lista las tres situaciones ordenadas por fecha de inicio descendente', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();

    const finalizado = await profesor
      .post('/api/planes')
      .send(cuerpo(semilla, { fechaDesde: sumarDias(hoy, -60) }))
      .expect(201);
    const vigente = await crearPlanVigente(profesor, semilla);
    const futuro = await profesor
      .post('/api/planes')
      .send(cuerpo(semilla, { fechaDesde: sumarDias(hoy, 30) }))
      .expect(201);

    const respuesta = await profesor
      .get(`/api/planes?alumnoId=${semilla.alumnoId}`)
      .expect(200);

    expect(
      respuesta.body.items.map((item: { situacion: string }) => item.situacion),
    ).toEqual(['futuro', 'vigente', 'finalizado']);
    expect(
      respuesta.body.items.map((item: { id: number }) => item.id),
    ).toEqual([futuro.body.id, vigente.id, finalizado.body.id]);
  });

  it('[PLAN-HIST-04] [HU-4] responde 403 con el historial de un alumno no asignado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get(`/api/planes?alumnoId=${semilla.alumnoAjenoId}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-HIST-04] [HU-4] responde 403 cuando un alumno pide el historial de otro', async () => {
    const semilla = await seed();
    const alumno = await sesionDe(semilla.alumnoEmail);

    const respuesta = await alumno
      .get(`/api/planes?alumnoId=${semilla.alumnoAjenoId}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_AJENO');
  });

  it('responde 404 con el historial de un alumno inexistente', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get('/api/planes?alumnoId=999999')
      .expect(404);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ENCONTRADO');
  });

  it('[PLAN-HIST-04] [HU-4] permite al profesor consultar el historial de un alumno dado de baja', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get(`/api/planes?alumnoId=${semilla.alumnoBajaId}`)
      .expect(200);

    expect(respuesta.body.items).toEqual([]);
  });
});

describe('GET /api/planes/:planId', () => {
  it('[PLAN-HIST-05] [HU-4] responde 200 al profesor asignado con el detalle', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .get(`/api/planes/${plan.id}`)
      .expect(200);

    expect(respuesta.body).toMatchObject({
      id: plan.id,
      numeroPlan: 1,
      alumno: { id: semilla.alumnoId },
      objetivo: { id: semilla.objetivoId },
      profesorId: semilla.profesorId,
    });
    expect(respuesta.body.prescripcionesSemanales).toHaveLength(4);
  });

  it('[PLAN-HIST-05] [HU-4] responde 200 al alumno titular', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const alumno = await sesionDe(semilla.alumnoEmail);

    await alumno.get(`/api/planes/${plan.id}`).expect(200);
  });

  it('[PLAN-HIST-05] [HU-4] [RN-08] devuelve el detalle de un plan finalizado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    const plan = await profesor
      .post('/api/planes')
      .send(cuerpo(semilla, { fechaDesde: sumarDias(hoy, -60) }))
      .expect(201);

    const respuesta = await profesor
      .get(`/api/planes/${plan.body.id}`)
      .expect(200);

    expect(respuesta.body).toMatchObject({
      id: plan.body.id,
      numeroPlan: 1,
      fechaDesde: sumarDias(hoy, -60),
      fechaHasta: sumarDias(hoy, -33),
      comentario: 'plan base',
      alumno: { id: semilla.alumnoId },
      objetivo: { id: semilla.objetivoId },
      profesorId: semilla.profesorId,
    });
    expect(respuesta.body.prescripcionesSemanales).toHaveLength(4);
  });

  it('[PLAN-HIST-05] [HU-4] responde 403 cuando el plan es de un alumno no asignado', async () => {
    const semilla = await seed();
    const profesorAjeno = await sesionDe(semilla.profesor2Email);
    const plan = await crearPlanVigente(profesorAjeno, semilla, {
      alumnoId: semilla.alumnoAjenoId,
    });
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get(`/api/planes/${plan.id}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-HIST-05] [HU-4] responde 404 cuando el plan no existe', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor.get('/api/planes/999999').expect(404);

    expect(respuesta.body.code).toBe('PLAN_NO_ENCONTRADO');
  });

  it('responde 400 con un identificador inválido', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    await profesor.get('/api/planes/abc').expect(400);
  });
});

describe('DELETE /api/planes/:planId', () => {
  it('[PLAN-ELIM-01] [HU-7] elimina un plan sin entrenamientos y responde 204', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    await profesor.delete(`/api/planes/${plan.id}`).expect(204);
    await profesor.get(`/api/planes/${plan.id}`).expect(404);
  });

  it('[PLAN-ELIM-02] [HU-7] responde 409 cuando el plan tiene entrenamientos', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const em = baseDeDatos().em.fork();
    const alumno = await em.findOneOrFail(Alumno, semilla.alumnoId);
    const planRef = await em.findOneOrFail(Plan, plan.id);
    em.persist(
      Object.assign(new Entrenamiento(), {
        fecha: new Date(),
        alumno,
        plan: planRef,
        createdAt: alta,
      }),
    );
    await em.flush();

    const respuesta = await profesor
      .delete(`/api/planes/${plan.id}`)
      .expect(409);

    expect(respuesta.body.code).toBe('PLAN_CON_ENTRENAMIENTOS');
    await profesor.get(`/api/planes/${plan.id}`).expect(200);
  });

  it('[PLAN-ELIM-03] [HU-7] responde 401 sin sesión', async () => {
    await seed();

    await servidor().delete('/api/planes/1').expect(401);
  });

  it('[PLAN-ELIM-03] [HU-7] responde 403 cuando la sesión no tiene plan:eliminar', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const sinPermiso = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sinPermiso
      .delete(`/api/planes/${plan.id}`)
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('[PLAN-ELIM-03] [HU-7] responde 403 cuando el plan es de un alumno no asignado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const profesorAjeno = await sesionDe(semilla.profesor2Email);

    const respuesta = await profesorAjeno
      .delete(`/api/planes/${plan.id}`)
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-ELIM-03] [HU-7] responde 404 cuando el plan no existe', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor.delete('/api/planes/999999').expect(404);

    expect(respuesta.body.code).toBe('PLAN_NO_ENCONTRADO');
  });

  it('responde 400 con un identificador inválido', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    await profesor.delete('/api/planes/abc').expect(400);
  });
});

describe('PUT /api/planes/:planId', () => {
  it('[PLAN-MODIF-01] [HU-6] conserva los identificadores de los días al reordenarlos', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla, {
      dias: [{ fuerza: semilla.fuerza }, { fuerza: semilla.fuerza }],
    });

    const detalle = await profesor.get(`/api/planes/${plan.id}`).expect(200);
    const dias = detalle.body.dias as {
      id: number;
      orden: number;
      ejercicios: { ejercicioId: number }[];
    }[];
    expect(dias).toHaveLength(2);
    const [primero, segundo] = dias;
    expect(primero.id).toEqual(expect.any(Number));
    expect(segundo.id).toEqual(expect.any(Number));
    expect(primero.id).not.toBe(segundo.id);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          dias: [
            {
              id: segundo.id,
              fuerza: segundo.ejercicios.map((ejercicio) => ejercicio.ejercicioId),
            },
            {
              id: primero.id,
              fuerza: primero.ejercicios.map((ejercicio) => ejercicio.ejercicioId),
            },
          ],
        }),
      )
      .expect(200);

    expect(
      respuesta.body.dias.map((dia: { id: number }) => dia.id),
    ).toEqual([segundo.id, primero.id]);

    const persistido = await profesor
      .get(`/api/planes/${plan.id}`)
      .expect(200);
    expect(
      persistido.body.dias.map((dia: { id: number }) => dia.id),
    ).toEqual([segundo.id, primero.id]);
  });

  it('[PLAN-MODIF-01] [HU-6] modifica el plan y responde 200 con la fecha y la situación', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          cantidadSemanas: 6,
          comentario: 'ajuste',
          prescripcionesSemanales: [1, 2, 3, 4, 5, 6].map(() => ({
            series: 4,
            cantidadObjetivo: 8,
            rir: 1,
            segundosDeDescanso: 60,
          })),
        }),
      )
      .expect(200);

    expect(respuesta.body.fechaHasta).toBe(
      sumarDias(fechaVigente(), 6 * 7 - 1),
    );
    expect(respuesta.body.numeroPlan).toBe(plan.numeroPlan);
    expect(respuesta.body.situacion).toBe('vigente');
  });

  it('[PLAN-MODIF-02] [HU-6] responde 409 cuando el plan está finalizado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla, {
      fechaDesde: sumarDias(fechaHoyArgentina(), -60),
    });

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla))
      .expect(409);

    expect(respuesta.body.code).toBe('PLAN_FINALIZADO');
  });

  it('[PLAN-MODIF-03] [HU-6] responde 409 cuando el período se solapa', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    await crearPlanVigente(profesor, semilla, {
      fechaDesde: sumarDias(fechaVigente(), 28),
    });

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: sumarDias(fechaVigente(), 7),
        }),
      )
      .expect(409);

    expect(respuesta.body.code).toBe('PLAN_SOLAPADO');
  });

  it('[PLAN-MODIF-04] [HU-6] responde 400 cuando se intenta cambiar el alumno', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    await profesor
      .put(`/api/planes/${plan.id}`)
      .send(cuerpo(semilla, { fechaDesde: fechaVigente() }))
      .expect(400);
  });

  it('[PLAN-MODIF-04] [HU-6] responde 400 con una duración inválida', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          cantidadSemanas: 3,
        }),
      )
      .expect(400);
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-03] responde 400 con más de cinco días', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          dias: Array.from({ length: 6 }, () => ({ fuerza: semilla.fuerza })),
        }),
      )
      .expect(400);

    expect(respuesta.body.code).toBe('PLAN_DIAS_FUERA_DE_RANGO');
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-03] responde 400 cuando el plan no incluye días', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente(), dias: [] }))
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          campo: 'dias',
          mensaje: 'El plan debe incluir al menos un día.',
        }),
      ]),
    );
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-07] responde 400 con menos prescripciones que semanas', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const base = cuerpo(semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          cantidadSemanas: 4,
          prescripcionesSemanales: base.prescripcionesSemanales.slice(0, 3),
        }),
      )
      .expect(400);

    expect(respuesta.body.code).toBe('PRESCRIPCIONES_INCOMPLETAS');
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-07] responde 400 con más prescripciones que semanas', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const base = cuerpo(semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          cantidadSemanas: 4,
          prescripcionesSemanales: [
            ...base.prescripcionesSemanales,
            {
              series: 3,
              cantidadObjetivo: 10,
              rir: 2,
              segundosDeDescanso: 90,
            },
          ],
        }),
      )
      .expect(400);

    expect(respuesta.body.code).toBe('PRESCRIPCIONES_INCOMPLETAS');
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-05] responde 400 con un ejercicio repetido en la fuerza de un día', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          dias: [{ fuerza: [...semilla.fuerza, ...semilla.fuerza] }],
        }),
      )
      .expect(400);

    expect(respuesta.body.code).toBe('EJERCICIO_REPETIDO_EN_DIA');
  });

  it('[PLAN-MODIF-04] [HU-6] [RN-05] responde 400 con el mismo ejercicio en movilidad y core', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          movilidad: semilla.movilidad,
          core: semilla.movilidad,
        }),
      )
      .expect(400);

    expect(respuesta.body.code).toBe('EJERCICIO_REPETIDO_EN_DIA');
  });

  it('[PLAN-MODIF-04] [HU-6] responde 400 cuando el cuerpo incluye numeroPlan', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(
        cuerpoSinAlumno(semilla, {
          fechaDesde: fechaVigente(),
          numeroPlan: 1,
        }),
      )
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'numeroPlan' }),
      ]),
    );
  });

  it('[PLAN-MODIF-01] [HU-6] devuelve la foto del ejercicio en la respuesta de la modificación', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    const respuesta = await profesor
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente() }))
      .expect(200);

    expect(respuesta.body.movilidad[0]).toMatchObject({
      ejercicioId: semilla.movilidad[0],
      foto: 'http://almacenamiento/movilidad-clave',
    });
  });

  it('[PLAN-MODIF-05] [HU-6] responde 401 sin sesión', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);

    await servidor()
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente() }))
      .expect(401);
  });

  it('[PLAN-MODIF-05] [HU-6] responde 403 cuando la sesión no tiene plan:editar', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const sinPermiso = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sinPermiso
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente() }))
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('[PLAN-MODIF-05] [HU-6] responde 403 cuando el plan es de un alumno no asignado', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const plan = await crearPlanVigente(profesor, semilla);
    const profesorAjeno = await sesionDe(semilla.profesor2Email);

    const respuesta = await profesorAjeno
      .put(`/api/planes/${plan.id}`)
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente() }))
      .expect(403);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ASIGNADO');
  });

  it('[PLAN-MODIF-05] [HU-6] responde 404 cuando el plan no existe', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .put('/api/planes/999999')
      .send(cuerpoSinAlumno(semilla, { fechaDesde: fechaVigente() }))
      .expect(404);

    expect(respuesta.body.code).toBe('PLAN_NO_ENCONTRADO');
  });
});


describe('GET /api/planes/seguimiento', () => {
  it('[PLAN-SEGUI-01] [HU-5] responde 200 con items (sin_plan y por_terminar)', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Plan vigente que termina en 5 días (dentro de los 7 por defecto)
    await insertarPlanRaw(semilla, semilla.alumnoId, sumarDias(hoy, -2), 1);

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    expect(respuesta.body).toHaveProperty('items');
    expect(Array.isArray(respuesta.body.items)).toBe(true);
    const porTerminar = respuesta.body.items.find(
      (i: { estado: string }) => i.estado === 'por_terminar',
    );
    expect(porTerminar).toBeDefined();
    expect(porTerminar.alumno.id).toBe(semilla.alumnoId);
    expect(porTerminar.fechaFin).toBe(sumarDias(hoy, 4));
  });

  it('[PLAN-SEGUI-01] [HU-5] [RN-08] responde 200 con un item sin_plan cuando el alumno no tiene plan vigente', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    // No insertar ningún plan para el alumno → sin_plan con fechaFin: null

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    expect(respuesta.body).toHaveProperty('items');
    const sinPlan = respuesta.body.items.find(
      (i: { estado: string }) => i.estado === 'sin_plan',
    );
    expect(sinPlan).toBeDefined();
    expect(sinPlan.alumno.id).toBe(semilla.alumnoId);
    expect(sinPlan.fechaFin).toBeNull();
  });

  it('[PLAN-SEGUI-01] [HU-5] [RN-08] lista como sin_plan al alumno cuyo único plan es futuro', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Único plan: futuro (arranca después de hoy) → no hay plan vigente.
    await insertarPlanRaw(semilla, semilla.alumnoId, sumarDias(hoy, 2), 4);

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    const item = respuesta.body.items.find(
      (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoId,
    );
    expect(item).toMatchObject({ estado: 'sin_plan', fechaFin: null });
    expect(item.alumno.id).toBe(semilla.alumnoId);
  });

  it('[PLAN-SEGUI-02] [HU-5] [RN-08] aplica el umbral N: no lista a 7 días y sí a 10 días', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Plan vigente que termina en 8 días: fuera de la ventana de 7, dentro de la de 10.
    await insertarPlanRaw(semilla, semilla.alumnoId, sumarDias(hoy, -5), 2);

    const siete = await profesor
      .get('/api/planes/seguimiento?dias=7')
      .expect(200);
    expect(
      siete.body.items.find(
        (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoId,
      ),
    ).toBeUndefined();

    const diez = await profesor
      .get('/api/planes/seguimiento?dias=10')
      .expect(200);
    const item = diez.body.items.find(
      (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoId,
    );
    expect(item).toMatchObject({
      estado: 'por_terminar',
      fechaFin: sumarDias(hoy, 8),
    });
  });

  it('[PLAN-SEGUI-03] [HU-5] [RN-40] excluye el plan posterior de la semana siguiente y conserva el de la semana posterior', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Segundo alumno activo del mismo profesor: se reactiva el alumno dado de
    // baja del seed para no inventar fixtures nuevos.
    await reactivarAlumno(semilla.alumnoBajaId);

    const fechaFinVigente = sumarDias(hoy, 3);
    const semanaProxima = rangoSemanaProxima(fechaFinVigente);

    // Alumno con plan vigente y plan posterior en la semana siguiente → excluido.
    await insertarPlanRaw(semilla, semilla.alumnoId, sumarDias(hoy, -10), 2);
    await insertarPlanRaw(semilla, semilla.alumnoId, semanaProxima.desde, 4);

    // Alumno con plan vigente y plan posterior la semana después → por_terminar.
    await insertarPlanRaw(semilla, semilla.alumnoBajaId, sumarDias(hoy, -10), 2);
    await insertarPlanRaw(
      semilla,
      semilla.alumnoBajaId,
      sumarDias(semanaProxima.hasta, 1),
      4,
    );

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    expect(
      respuesta.body.items.find(
        (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoId,
      ),
    ).toBeUndefined();

    const incluido = respuesta.body.items.find(
      (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoBajaId,
    );
    expect(incluido).toMatchObject({
      estado: 'por_terminar',
      fechaFin: fechaFinVigente,
    });
  });

  it('[PLAN-SEGUI-01] [HU-5] [RN-08] no cuenta un plan dado de baja y muestra al alumno como sin_plan', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Plan vigente que luego se da de baja lógica → deja de contar como vigente.
    const planId = await insertarPlanRaw(
      semilla,
      semilla.alumnoId,
      sumarDias(hoy, -7),
      4,
    );
    await darDeBajaPlan(planId, semilla.profesorUsuarioId);

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    const item = respuesta.body.items.find(
      (i: { alumno: { id: number } }) => i.alumno.id === semilla.alumnoId,
    );
    expect(item).toMatchObject({ estado: 'sin_plan', fechaFin: null });
  });

  it('[PLAN-SEGUI-06] [HU-5] [RN-32] responde 403 cuando el profesor está dado de baja', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.profesorInactivoEmail);

    const respuesta = await sesion
      .get('/api/planes/seguimiento')
      .expect(403);

    expect(respuesta.body.code).toBe('PROFESOR_NO_ACTIVO');
  });

  it('[PLAN-SEGUI-05] [HU-5] responde 200 con items vacíos cuando no hay alumnos en esas condiciones', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);
    const hoy = fechaHoyArgentina();
    // Plan vigente que termina en 30 días (fuera de los 7 por defecto)
    await insertarPlanRaw(semilla, semilla.alumnoId, sumarDias(hoy, -2), 5);

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    expect(respuesta.body).toEqual({ items: [] });
  });

  it('[PLAN-SEGUI-06] [HU-5] responde 400 con dias=0', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    await profesor.get('/api/planes/seguimiento?dias=0').expect(400);
  });

  it('[PLAN-SEGUI-06] [HU-5] responde 400 con dias=-1', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    await profesor.get('/api/planes/seguimiento?dias=-1').expect(400);
  });

  it('[PLAN-SEGUI-06] [HU-5] responde 400 con dias=366 y explica el máximo en español', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get('/api/planes/seguimiento?dias=366')
      .expect(400);

    expect(respuesta.body.errores).toEqual([
      { campo: 'dias', mensaje: 'Los días deben ser menores o iguales a 365.' },
    ]);
  });

  it('[PLAN-SEGUI-06] [HU-5] responde 401 sin sesión', async () => {
    await seed();

    await request(app!.getHttpServer())
      .get('/api/planes/seguimiento')
      .expect(401);
  });

  it('[PLAN-SEGUI-06] [HU-5] responde 403 sin plan:consultar', async () => {
    const semilla = await seed();
    const sesion = await sesionDe(semilla.sinPermisoEmail);

    const respuesta = await sesion
      .get('/api/planes/seguimiento')
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
  });

  it('seguimiento no es capturado por :planId', async () => {
    const semilla = await seed();
    const profesor = await sesionDe(semilla.profesorEmail);

    const respuesta = await profesor
      .get('/api/planes/seguimiento')
      .expect(200);

    expect(respuesta.body).toHaveProperty('items');
  });
});


async function insertarPlanRaw(
  semilla: Semilla,
  alumnoId: number,
  fechaDesde: string,
  cantidadSemanas = 4,
): Promise<number> {
  const fechaHasta = sumarDias(fechaDesde, cantidadSemanas * 7 - 1);
  // El índice parcial `plan_alumno_numero_unique` exige numeración única por
  // alumno entre los planes vivos; se continúa la secuencia existente.
  const [filaNumero] = await baseDeDatos().em
    .getConnection()
    .execute<{ maximo: number | null }[]>(
      `select max(numero_plan) as maximo from plan where alumno_id = ?`,
      [alumnoId],
      'all',
    );
  const numeroPlan = Number(filaNumero?.maximo ?? 0) + 1;
  const [fila] = await baseDeDatos().em
    .getConnection()
    .execute<{ id: number }[]>(
      `insert into plan (fecha_desde, fecha_hasta, numero_plan, fecha_registro,
         alumno_id, profesor_id, objetivo_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?) returning id`,
      [
        fechaDesde,
        fechaHasta,
        numeroPlan,
        alta,
        alumnoId,
        semilla.profesorId,
        semilla.objetivoId,
        alta,
      ],
    );
  return fila.id;
}

async function reactivarAlumno(alumnoId: number): Promise<void> {
  await baseDeDatos().em
    .getConnection()
    .execute(
      'update alumno set activo = true, deleted_at = null, deleted_by_id = null where id = ?',
      [alumnoId],
    );
}

async function darDeBajaPlan(
  planId: number,
  actorUsuarioId: number,
): Promise<void> {
  await baseDeDatos().em
    .getConnection()
    .execute(
      'update plan set deleted_at = ?, deleted_by_id = ? where id = ?',
      [alta, actorUsuarioId, planId],
    );
}
