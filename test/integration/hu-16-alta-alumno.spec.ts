import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { ALUMNO_REPOSITORY } from '../../src/modules/alumnos/alumnos.repository-tokens.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../src/modules/alumnos/domain/interfaces/alumno.repository.interface.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import {
  NOMBRES_PERMISO,
  NOMBRES_ROL,
} from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { leerConfiguracionSesion } from '../../src/modules/auth/infrastructure/config/jwt-config.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ProfesoresModule } from '../../src/modules/profesores/profesores.module.js';
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

/**
 * Casos de prueba ALUM-ALTA-01..17 de la HU 16.
 *
 * Todas las verificaciones son observables desde el backend. La interacción del
 * formulario —el diálogo de confirmación y el selector de profesor— no se
 * automatiza como tal: se ejerce a través de los endpoints que la respaldan.
 */
const RUTAS = {
  alta: '/api/alumnos',
  login: '/api/auth/login',
  nomina: '/api/alumnos/nomina',
  asignados: '/api/alumnos/asignados',
  profesores: '/api/profesores',
} as const;

const CLAVE = 'clave-de-pruebas-hu-16';
const FECHA_SEED = new Date('2026-01-01T10:00:00Z');
const DOCUMENTO_NUEVO = '9900001';
const EMAIL_NUEVO = 'ana.gomez@gym.test';

let entorno: EntornoPostgres;
let app: INestApplication<App>;
let passwordHash: string;
let escenario: Escenario;

interface Escenario {
  admin: Usuario;
  profesor: Profesor;
  profesorBaja: Profesor;
  otroProfesor: Profesor;
  alumnoActivo: Alumno;
  alumnoBaja: Alumno;
  usuarioBaja: Usuario;
  acceso: string;
}

interface DatosAlta {
  nombre: string;
  fechaNacimiento: string;
  numeroDocumento: string;
  numeroTelefono: string;
  email: string;
  profesorId: number;
  observaciones?: string | null;
  fechaIngreso?: string;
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
      AlumnosModule,
      ProfesoresModule,
    ],
  }).compile();

  app = modulo.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(crearValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.setGlobalPrefix('api');
  await app.init();
}, 180_000);

beforeEach(async () => {
  vi.restoreAllMocks();
  await vaciarTablas(entorno.orm);
  escenario = await sembrar();
});

afterAll(async () => {
  try {
    await app?.close();
  } finally {
    if (entorno) await cerrarPostgres(entorno);
  }
});

function cliente() {
  return request(app.getHttpServer());
}

function lector() {
  return entorno.orm.em.fork();
}

/**
 * Base mínima de identidad: Administrador con los permisos del alta y del
 * selector, Profesor activo y dado de baja, Alumno activo y dado de baja, y un
 * Usuario dado de baja sin perfil.
 */
async function sembrar(): Promise<Escenario> {
  const em = lector();
  const permiso = (nombre: string) =>
    em.create(Permiso, { nombre, createdAt: FECHA_SEED });
  const permisos = {
    crearAlumno: permiso(NOMBRES_PERMISO.ALUMNO_CREAR),
    consultarAlumno: permiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR),
    nomina: permiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR_NOMINA),
    consultarProfesor: permiso(NOMBRES_PERMISO.PROFESOR_CONSULTAR),
    eliminarProfesor: permiso(NOMBRES_PERMISO.PROFESOR_ELIMINAR),
  };
  const rolAdmin = em.create(Rol, {
    nombre: NOMBRES_ROL.ADMINISTRADOR,
    permisos: Object.values(permisos),
    createdAt: FECHA_SEED,
  });
  const rolProfesor = em.create(Rol, {
    nombre: NOMBRES_ROL.PROFESOR,
    permisos: [permisos.consultarAlumno],
    createdAt: FECHA_SEED,
  });
  const rolAlumno = em.create(Rol, {
    nombre: NOMBRES_ROL.ALUMNO,
    createdAt: FECHA_SEED,
  });

  const usuario = (email: string, rol: Rol) => {
    const cuenta = Usuario.crear({ email, rol, passwordHash });
    cuenta.createdAt = FECHA_SEED;
    em.persist(cuenta);
    return cuenta;
  };

  const crearProfesor = (nombre: string, documento: string, email: string) => {
    const perfil = Profesor.crear({
      usuario: usuario(email, rolProfesor),
      nombre,
      fechaNacimiento: '1980-01-01',
      numeroDocumento: documento,
      numeroTelefono: '3534123456',
      fechaIngreso: FECHA_SEED,
    });
    perfil.createdAt = FECHA_SEED;
    em.persist(perfil);
    return perfil;
  };

  const crearAlumno = (
    nombre: string,
    documento: string,
    email: string,
    asignadoA: Profesor,
  ) => {
    const perfil = Alumno.crear({
      usuario: usuario(email, rolAlumno),
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento: documento,
      numeroTelefono: '4561234',
      fechaIngreso: FECHA_SEED,
      profesorAsignado: asignadoA,
    });
    perfil.createdAt = FECHA_SEED;
    em.persist(perfil);
    return perfil;
  };

  const admin = usuario('admin@gym.test', rolAdmin);
  const profesor = crearProfesor(
    'Martín Pérez',
    '11000000',
    'profesor@gym.test',
  );
  const profesorBaja = crearProfesor(
    'Laura Pérez',
    '12000000',
    'profesor.baja@gym.test',
  );
  const otroProfesor = crearProfesor(
    'Carlos Ruiz',
    '13000000',
    'otro.profesor@gym.test',
  );
  const alumnoActivo = crearAlumno(
    'Semilla Activo',
    '5000000',
    'alumno.semilla@gym.test',
    profesor,
  );
  const alumnoBaja = crearAlumno(
    'Semilla Baja',
    '5000001',
    'alumno.baja@gym.test',
    profesor,
  );
  const usuarioBaja = usuario('usuario.baja@gym.test', rolAlumno);

  await em.flush();

  const baja = {
    deletedAt: FECHA_SEED,
    deletedById: admin.id,
    updatedAt: FECHA_SEED,
    updatedById: admin.id,
  };
  profesorBaja.darDeBaja();
  Object.assign(profesorBaja, baja);
  Object.assign(profesorBaja.usuario, baja);
  alumnoBaja.darDeBaja();
  Object.assign(alumnoBaja, baja);
  Object.assign(alumnoBaja.usuario, baja);
  Object.assign(usuarioBaja, baja);
  await em.flush();

  return {
    admin,
    profesor,
    profesorBaja,
    otroProfesor,
    alumnoActivo,
    alumnoBaja,
    usuarioBaja,
    acceso: await cookieDe(admin),
  };
}

async function cookieDe(usuario: Usuario): Promise<string> {
  const { secretoAccess } = leerConfiguracionSesion();
  const jwt = await new JwtService().signAsync(
    { sub: usuario.id, tipo: 'access' },
    { secret: secretoAccess },
  );
  return `access=${jwt}`;
}

function datosValidos(ajustes: Partial<DatosAlta> = {}): DatosAlta {
  return {
    nombre: 'Ana Gómez',
    fechaNacimiento: '1994-03-01',
    numeroDocumento: DOCUMENTO_NUEVO,
    numeroTelefono: '+54 9 353 4123456',
    email: EMAIL_NUEVO,
    profesorId: escenario.profesor.id,
    observaciones: 'Ingresa con objetivos de fuerza',
    ...ajustes,
  };
}

function alta(datos: DatosAlta, acceso = escenario.acceso) {
  return cliente().post(RUTAS.alta).set('Cookie', acceso).send(datos);
}

async function comprobarQueNoSeCreo(
  numeroDocumento: string,
  email: string,
): Promise<void> {
  const em = lector();
  expect(await em.count(Alumno, { numeroDocumento }, { filters: false })).toBe(
    0,
  );
  expect(
    await em.count(
      Usuario,
      { email: email.trim().toLowerCase() },
      {
        filters: false,
      },
    ),
  ).toBe(0);
}

it('[ALUM-ALTA-01] [HU-16] [RN-32] [RN-33] registra un alumno activo con profesor y permite iniciar sesión con su documento', async () => {
  const datos = datosValidos({
    numeroDocumento: '0123456',
    observaciones: 'Ingresa con objetivos de fuerza',
  });

  const respuesta = await alta(datos).expect(201);

  const em = lector();
  const alumno = await em.findOneOrFail(
    Alumno,
    { numeroDocumento: '0123456' },
    { populate: ['profesorAsignado', 'usuario', 'usuario.rol'] },
  );
  expect(respuesta.body).toEqual({
    id: alumno.id,
    mensaje: 'El alumno fue registrado correctamente.',
  });
  expect(alumno).toMatchObject({
    nombre: datos.nombre,
    fechaNacimiento: datos.fechaNacimiento,
    numeroDocumento: '0123456',
    numeroTelefono: datos.numeroTelefono,
    observaciones: datos.observaciones,
    activo: true,
    profesorAsignadoId: escenario.profesor.id,
  });
  expect(alumno.usuario).toMatchObject({
    email: datos.email,
    rol: { nombre: NOMBRES_ROL.ALUMNO },
  });
  expect(alumno.usuario.passwordHash).not.toBe('0123456');

  const login = await cliente()
    .post(RUTAS.login)
    .send({ email: datos.email, password: '0123456' })
    .expect(200);
  expect(login.body).toMatchObject({
    email: datos.email,
    rol: NOMBRES_ROL.ALUMNO,
  });
});

it.each([
  { escenario: 'omitiéndolas', observaciones: undefined },
  { escenario: 'enviándolas como null', observaciones: null },
])(
  '[ALUM-ALTA-02] [HU-16] registra el alumno $escenario',
  async ({ observaciones }) => {
    const datos = datosValidos(
      observaciones === undefined
        ? { observaciones: undefined }
        : { observaciones },
    );

    await alta(datos).expect(201);

    const alumno = await lector().findOneOrFail(
      Alumno,
      { numeroDocumento: datos.numeroDocumento },
      { populate: ['usuario'] },
    );
    expect(alumno).toMatchObject({
      nombre: datos.nombre,
      fechaNacimiento: datos.fechaNacimiento,
      numeroTelefono: datos.numeroTelefono,
      observaciones: null,
      activo: true,
      profesorAsignadoId: escenario.profesor.id,
      usuario: { email: datos.email },
    });
  },
);

it('[ALUM-ALTA-03] [HU-16] asigna la fecha de ingreso actual cuando se omite y conserva la indicada', async () => {
  const antes = Date.now();
  await alta(datosValidos({ numeroDocumento: '9900002' })).expect(201);
  const despues = Date.now();

  const porDefecto = await lector().findOneOrFail(Alumno, {
    numeroDocumento: '9900002',
  });
  expect(porDefecto.fechaIngreso.getTime()).toBeGreaterThanOrEqual(antes);
  expect(porDefecto.fechaIngreso.getTime()).toBeLessThanOrEqual(despues);
  expect(porDefecto.fechaIngreso).toEqual(porDefecto.createdAt);

  await alta(
    datosValidos({
      numeroDocumento: '9900003',
      email: 'explicita@gym.test',
      fechaNacimiento: '1994-03-01',
      fechaIngreso: '2026-12-04T15:30:00-03:00',
    }),
  ).expect(201);

  const conFecha = await lector().findOneOrFail(Alumno, {
    numeroDocumento: '9900003',
  });
  expect(conFecha.activo).toBe(true);
  expect(conFecha.fechaIngreso.toISOString()).toBe('2026-12-04T18:30:00.000Z');
});

it.each([
  { campo: 'nombre' },
  { campo: 'fechaNacimiento' },
  { campo: 'numeroDocumento' },
  { campo: 'numeroTelefono' },
  { campo: 'email' },
  { campo: 'profesorId' },
])('[ALUM-ALTA-04] [HU-16] impide el alta sin $campo', async ({ campo }) => {
  const datos: Record<string, unknown> = { ...datosValidos() };
  delete datos[campo];

  const respuesta = await alta(datos as unknown as DatosAlta).expect(400);
  expect(respuesta.body.errores).toEqual(
    expect.arrayContaining([expect.objectContaining({ campo })]),
  );
  await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
});

it.each([
  {
    dato: 'email sin arroba',
    campo: 'email',
    parcial: { email: 'juan.example.com' },
  },
  {
    dato: 'teléfono con letras',
    campo: 'numeroTelefono',
    parcial: { numeroTelefono: 'abc' },
  },
  {
    dato: 'teléfono sin dígitos',
    campo: 'numeroTelefono',
    parcial: { numeroTelefono: '----' },
  },
  {
    dato: 'DNI con letras',
    campo: 'numeroDocumento',
    parcial: { numeroDocumento: '12A45678' },
  },
  {
    dato: 'DNI con separadores',
    campo: 'numeroDocumento',
    parcial: { numeroDocumento: '12.345.678' },
  },
  {
    dato: 'DNI con menos de 7 dígitos',
    campo: 'numeroDocumento',
    parcial: { numeroDocumento: '123456' },
  },
  {
    dato: 'fecha de nacimiento inexistente',
    campo: 'fechaNacimiento',
    parcial: { fechaNacimiento: '2026-02-30' },
  },
  {
    dato: 'fecha de ingreso sin zona horaria',
    campo: 'fechaIngreso',
    parcial: { fechaIngreso: '2026-12-04T15:30:00' },
  },
  {
    dato: 'fecha de ingreso inexistente',
    campo: 'fechaIngreso',
    parcial: { fechaIngreso: '2026-02-30T15:30:00-03:00' },
  },
])('[ALUM-ALTA-05] [HU-16] rechaza $dato', async ({ campo, parcial }) => {
  const datos = { ...datosValidos(), ...parcial } as DatosAlta;

  const respuesta = await alta(datos).expect(400);
  expect(respuesta.body.errores).toEqual(
    expect.arrayContaining([expect.objectContaining({ campo })]),
  );
  await comprobarQueNoSeCreo(
    DOCUMENTO_NUEVO,
    typeof parcial.email === 'string' ? parcial.email : EMAIL_NUEVO,
  );
});

it.each([
  {
    titular: 'un Alumno activo',
    email: () => escenario.alumnoActivo.usuario.email,
  },
  {
    titular: 'un Profesor activo',
    email: () => escenario.profesor.usuario.email,
  },
  {
    titular: 'un usuario dado de baja',
    email: () => escenario.usuarioBaja.email,
  },
  { titular: 'un Administrador', email: () => escenario.admin.email },
])(
  '[ALUM-ALTA-06] [HU-16] [RN-32] rechaza el email de $titular',
  async ({ email }) => {
    const existente = email();

    const respuesta = await alta(
      datosValidos({
        numeroDocumento: '9900010',
        email: ` ${existente.toUpperCase()} `,
      }),
    ).expect(409);

    expect(respuesta.body.code).toBe('USUARIO_DUPLICADO');
    const em = lector();
    expect(
      await em.count(Usuario, { email: existente }, { filters: false }),
    ).toBe(1);
    expect(
      await em.count(
        Alumno,
        { numeroDocumento: '9900010' },
        { filters: false },
      ),
    ).toBe(0);
  },
);

it.each([
  {
    estado: 'activo',
    documento: () => escenario.alumnoActivo.numeroDocumento,
    activo: true,
  },
  {
    estado: 'dado de baja',
    documento: () => escenario.alumnoBaja.numeroDocumento,
    activo: false,
  },
])(
  '[ALUM-ALTA-07] [HU-16] [RN-25] rechaza el documento de un alumno $estado sin reactivarlo',
  async ({ documento, activo }) => {
    const numeroDocumento = documento();
    const existente = await lector().findOneOrFail(
      Alumno,
      { numeroDocumento },
      { populate: ['usuario'] },
    );

    const respuesta = await alta(
      datosValidos({ numeroDocumento, email: 'nueva.cuenta@gym.test' }),
    ).expect(409);

    expect(respuesta.body.code).toBe('ALUMNO_DOCUMENTO_DUPLICADO');
    const em = lector();
    const conservado = await em.findOneOrFail(Alumno, existente.id, {
      populate: ['usuario'],
    });
    expect(conservado).toMatchObject({
      activo,
      deletedAt: activo ? null : FECHA_SEED,
      usuarioId: existente.usuarioId,
    });
    expect(
      await em.count(
        Usuario,
        { email: 'nueva.cuenta@gym.test' },
        {
          filters: false,
        },
      ),
    ).toBe(0);
  },
);

it('[ALUM-ALTA-08] [HU-16] [RN-25] admite el documento registrado solamente por un profesor', async () => {
  const respuesta = await alta(
    datosValidos({
      numeroDocumento: escenario.profesor.numeroDocumento,
      email: 'documento.compartido@gym.test',
    }),
  ).expect(201);

  const em = lector();
  const profesor = await em.findOneOrFail(
    Profesor,
    { numeroDocumento: escenario.profesor.numeroDocumento },
    { populate: ['usuario'] },
  );
  const alumno = await em.findOneOrFail(
    Alumno,
    { numeroDocumento: escenario.profesor.numeroDocumento },
    { populate: ['usuario'] },
  );
  expect(respuesta.body.id).toBe(alumno.id);
  expect(alumno.usuarioId).not.toBe(profesor.usuarioId);
  expect(alumno.usuario.email).toBe('documento.compartido@gym.test');
  expect(profesor.usuario.email).toBe(escenario.profesor.usuario.email);
});

it('[ALUM-ALTA-09] [HU-16] [RN-26] rechaza la asignación de un profesor dado de baja', async () => {
  const respuesta = await alta(
    datosValidos({ profesorId: escenario.profesorBaja.id }),
  ).expect(409);

  expect(respuesta.body.code).toBe('PROFESOR_INACTIVO');
  await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
});

it('[ALUM-ALTA-10] [HU-16] rechaza la asignación de un profesor inexistente', async () => {
  const respuesta = await alta(
    datosValidos({ profesorId: 2_147_483_647 }),
  ).expect(404);

  expect(respuesta.body.code).toBe('PROFESOR_NO_ENCONTRADO');
  await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
});

it.each([
  { busqueda: 'Martín Pérez', esperado: ['Martín Pérez'] },
  { busqueda: 'Pérez', esperado: ['Martín Pérez'] },
  { busqueda: 'Mart', esperado: ['Martín Pérez'] },
  { busqueda: 'Sin coincidencias', esperado: [] },
])(
  '[ALUM-ALTA-11] [HU-16] [RN-26] busca profesores activos por «$busqueda»',
  async ({ busqueda, esperado }) => {
    const respuesta = await cliente()
      .get(RUTAS.profesores)
      .query({ nombre: busqueda, estado: 'activo' })
      .set('Cookie', escenario.acceso)
      .expect(200);

    expect(
      respuesta.body.items.map((item: { nombre: string }) => item.nombre),
    ).toEqual(esperado);
    expect(
      respuesta.body.items.every(
        (item: { estado: string }) => item.estado === 'activo',
      ),
    ).toBe(true);
  },
);

it.each([
  { acceso: 'sin sesión', codigo: 401, preparar: async () => null },
  {
    acceso: 'sin permiso de alta',
    codigo: 403,
    preparar: async () => cookieDe(escenario.alumnoActivo.usuario),
  },
])(
  '[ALUM-ALTA-12] [HU-16] impide el alta $acceso',
  async ({ codigo, preparar }) => {
    const acceso = await preparar();
    const solicitud = cliente().post(RUTAS.alta).send(datosValidos());
    if (acceso !== null) solicitud.set('Cookie', acceso);

    await solicitud.expect(codigo);
    await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
  },
);

it('[ALUM-ALTA-13] [HU-16] [RN-32] [RN-33] completa la auditoría y rechaza los campos controlados por el sistema', async () => {
  const antes = Date.now();
  await alta(datosValidos({ numeroDocumento: '9900020' })).expect(201);
  const despues = Date.now();

  const em = lector();
  const alumno = await em.findOneOrFail(
    Alumno,
    { numeroDocumento: '9900020' },
    { populate: ['usuario', 'usuario.rol'] },
  );
  const usuario = alumno.usuario;
  expect(alumno.createdById).toBe(escenario.admin.id);
  expect(usuario.createdById).toBe(escenario.admin.id);
  expect(alumno.createdAt.getTime()).toBeGreaterThanOrEqual(antes);
  expect(alumno.createdAt.getTime()).toBeLessThanOrEqual(despues);
  expect(alumno.createdAt).toEqual(usuario.createdAt);
  for (const registro of [alumno, usuario]) {
    expect(registro.updatedAt).toBeNull();
    expect(registro.updatedById).toBeNull();
    expect(registro.deletedAt).toBeNull();
    expect(registro.deletedById).toBeNull();
  }
  expect(alumno.activo).toBe(true);
  expect(usuario.rol.nombre).toBe(NOMBRES_ROL.ALUMNO);

  const conCamposControlados = {
    ...datosValidos({
      numeroDocumento: '9900021',
      email: 'campos.controlados@gym.test',
    }),
    createdAt: FECHA_SEED.toISOString(),
    createdById: escenario.admin.id,
    updatedAt: null,
    rol: NOMBRES_ROL.ADMINISTRADOR,
    password: 'otra-clave',
    activo: false,
  };
  const respuesta = await alta(
    conCamposControlados as unknown as DatosAlta,
  ).expect(400);
  expect(respuesta.body.errores).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ campo: 'createdAt' }),
      expect.objectContaining({ campo: 'createdById' }),
      expect.objectContaining({ campo: 'rol' }),
      expect.objectContaining({ campo: 'password' }),
      expect.objectContaining({ campo: 'activo' }),
    ]),
  );
  await comprobarQueNoSeCreo('9900021', 'campos.controlados@gym.test');
});

it('[ALUM-ALTA-14] [HU-16] revierte el alta completa cuando PostgreSQL rechaza el perfil', async () => {
  const em = lector();
  await em.execute(
    "alter table alumno add constraint alumno_test_rechaza_alta check (nombre <> 'Ana Gómez')",
  );

  try {
    const respuesta = await alta(
      datosValidos({ numeroDocumento: '9900030' }),
    ).expect(500);
    expect(respuesta.body.code).toBe('ERROR_INTERNO');
    await comprobarQueNoSeCreo('9900030', EMAIL_NUEVO);
  } finally {
    await em.execute(
      'alter table alumno drop constraint alumno_test_rechaza_alta',
    );
  }
});

it.each([
  {
    dato: 'email',
    codigo: 'USUARIO_DUPLICADO',
    primera: () => datosValidos({ numeroDocumento: '9900031' }),
    segunda: () => datosValidos({ numeroDocumento: '9900032' }),
    campoPersistido: 'email',
  },
  {
    dato: 'documento',
    codigo: 'ALUMNO_DOCUMENTO_DUPLICADO',
    primera: () =>
      datosValidos({ numeroDocumento: '9900033', email: 'a15a@gym.test' }),
    segunda: () =>
      datosValidos({ numeroDocumento: '9900033', email: 'a15b@gym.test' }),
    campoPersistido: 'numeroDocumento',
  },
])(
  '[ALUM-ALTA-15] [HU-16] [RN-25] [RN-32] resuelve dos altas concurrentes que comparten $dato',
  async ({ codigo, primera, segunda }) => {
    const repositorio = app.get<IAlumnoRepository>(ALUMNO_REPOSITORY);
    const guardar = repositorio.createWithUsuario.bind(repositorio);
    const ambasPreparadas = deferred();
    let preparadas = 0;
    // Las dos solicitudes superan la comprobación previa antes de escribir.
    vi.spyOn(repositorio, 'createWithUsuario').mockImplementation(
      async (alumno, esperado) => {
        if (++preparadas === 2) ambasPreparadas.resolve();
        await ambasPreparadas.promise;
        return guardar(alumno, esperado);
      },
    );

    try {
      const respuestas = await Promise.all([
        alta(primera()).timeout(8000),
        alta(segunda()).timeout(8000),
      ]);
      expect(respuestas.map(({ status }) => status)).toEqual(
        expect.arrayContaining([201, 409]),
      );
      expect(respuestas.find(({ status }) => status === 409)?.body.code).toBe(
        codigo,
      );
    } finally {
      vi.restoreAllMocks();
      ambasPreparadas.resolve();
    }

    const em = lector();
    const primeraDatos = primera();
    const segundaDatos = segunda();
    if (codigo === 'USUARIO_DUPLICADO') {
      expect(
        await em.count(
          Alumno,
          {
            numeroDocumento: {
              $in: [primeraDatos.numeroDocumento, segundaDatos.numeroDocumento],
            },
          },
          { filters: false },
        ),
      ).toBe(1);
      expect(
        await em.count(
          Usuario,
          { email: primeraDatos.email },
          {
            filters: false,
          },
        ),
      ).toBe(1);
    } else {
      expect(
        await em.count(
          Alumno,
          { numeroDocumento: primeraDatos.numeroDocumento },
          { filters: false },
        ),
      ).toBe(1);
      expect(
        await em.count(
          Usuario,
          { email: { $in: [primeraDatos.email, segundaDatos.email] } },
          { filters: false },
        ),
      ).toBe(1);
    }
  },
  15_000,
);

it('[ALUM-ALTA-16] [HU-16] [RN-26] rechaza el alta cuando la baja del profesor se confirma primero', async () => {
  await cliente()
    .delete(`/api/profesores/${escenario.profesor.id}`)
    .set('Cookie', escenario.acceso)
    .expect(204);

  const respuesta = await alta(datosValidos()).expect(409);

  expect(respuesta.body.code).toBe('PROFESOR_INACTIVO');
  await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
});

it('[ALUM-ALTA-16] [HU-16] [RN-27] deja al alumno sin profesor cuando la baja del profesor se confirma después', async () => {
  const altaConfirmada = await alta(datosValidos()).expect(201);
  await cliente()
    .delete(`/api/profesores/${escenario.profesor.id}`)
    .set('Cookie', escenario.acceso)
    .expect(204);

  const em = lector();
  const alumno = await em.findOneOrFail(Alumno, altaConfirmada.body.id, {
    populate: ['profesorAsignado', 'usuario'],
  });
  expect(alumno).toMatchObject({
    activo: true,
    profesorAsignadoId: null,
    usuario: {
      email: EMAIL_NUEVO,
      deletedAt: null,
    },
  });
});

it('[HU-16] [RN-26] rechaza el alta cuando la baja del profesor se confirma entre la lectura y el bloqueo', async () => {
  const repositorio = app.get<IAlumnoRepository>(ALUMNO_REPOSITORY);
  const guardar = repositorio.createWithUsuario.bind(repositorio);
  // La baja se confirma después de la prevalidación y antes de adquirir el bloqueo.
  vi.spyOn(repositorio, 'createWithUsuario').mockImplementation(
    async (alumno, esperado) => {
      await cliente()
        .delete(`/api/profesores/${escenario.profesor.id}`)
        .set('Cookie', escenario.acceso)
        .expect(204);
      return guardar(alumno, esperado);
    },
  );

  const respuesta = await alta(datosValidos()).expect(409);
  expect(respuesta.body.code).toBe('PROFESOR_INACTIVO');
  await comprobarQueNoSeCreo(DOCUMENTO_NUEVO, EMAIL_NUEVO);
});

it.each([
  [
    'identidad distinta',
    () => ({ id: escenario.otroProfesor.id, activo: true }),
  ],
  [
    'instantánea inactiva',
    () => ({ id: escenario.profesor.id, activo: false }),
  ],
] as const)(
  '[HU-16] rechaza argumentos incoherentes al puerto por %s sin escribir',
  async (_caso, instantanea) => {
    const em = lector();
    const rol = await em.findOneOrFail(Rol, { nombre: NOMBRES_ROL.ALUMNO });
    const usuario = Usuario.crear({
      email: 'incoherente@gym.test',
      passwordHash,
      rol,
    });
    usuario.createdAt = FECHA_SEED;
    const alumno = Alumno.crear({
      usuario,
      nombre: 'Alumno Incoherente',
      fechaNacimiento: '2000-01-01',
      numeroDocumento: '9910000',
      numeroTelefono: '4561234',
      fechaIngreso: FECHA_SEED,
      profesorAsignado: escenario.profesor,
    });
    alumno.createdAt = FECHA_SEED;
    const repositorio = app.get<IAlumnoRepository>(ALUMNO_REPOSITORY);

    await expect(
      repositorio.createWithUsuario(alumno, instantanea()),
    ).rejects.toThrow(/asignación activa y coherente/);

    await comprobarQueNoSeCreo('9910000', 'incoherente@gym.test');
  },
);

it('[ALUM-ALTA-17] [HU-16] muestra al alumno en la nómina y entre los asignados de su profesor', async () => {
  const altaConfirmada = await alta(datosValidos()).expect(201);

  const nomina = await cliente()
    .get(RUTAS.nomina)
    .set('Cookie', escenario.acceso)
    .expect(200);
  expect(nomina.body.items).toContainEqual(
    expect.objectContaining({
      id: altaConfirmada.body.id,
      nombre: 'Ana Gómez',
      numeroDocumento: DOCUMENTO_NUEVO,
      email: EMAIL_NUEVO,
      activo: true,
      profesorAsignado: {
        id: escenario.profesor.id,
        nombre: 'Martín Pérez',
      },
    }),
  );

  const sesionProfesor = request.agent(app.getHttpServer());
  await sesionProfesor
    .post(RUTAS.login)
    .send({ email: escenario.profesor.usuario.email, password: CLAVE })
    .expect(200);
  const asignados = await sesionProfesor.get(RUTAS.asignados).expect(200);
  expect(asignados.body.items).toContainEqual(
    expect.objectContaining({
      id: altaConfirmada.body.id,
      nombre: 'Ana Gómez',
      activo: true,
    }),
  );
});
