import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import {
  NOMBRES_PERMISO,
  NOMBRES_ROL,
} from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from '../../src/modules/profesores/infrastructure/repositories/mikro-orm-profesor.repository.js';
import { ProfesoresModule } from '../../src/modules/profesores/profesores.module.js';
import { PROFESOR_REPOSITORY } from '../../src/modules/profesores/profesores.repository-tokens.js';
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
  type EntornoPostgres,
} from '../support/postgres.js';

const ALTA = '/api/profesores';
const LOGIN = '/api/auth/login';
const CLAVE = '30123456';
const ADMIN_EMAIL = 'admin@gym.test';
const ALUMNO_EMAIL = 'alumno@gym.test';
const ALUMNO_DOCUMENTO = '00000987';
const FECHA_SEED = new Date('2026-01-01T10:00:00Z');
const datos = {
  nombre: 'Ana Pérez',
  numeroDocumento: '0123456',
  numeroTelefono: '+54 9 11 1234 5678',
  fechaNacimiento: '1994-03-01',
  email: 'ana@gym.test',
};

let entorno: EntornoPostgres;
let app: INestApplication;
let passwordHash: string;
let administradorId: number;

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
  passwordHash = await new Argon2PasswordHasher().hash(CLAVE);
  const modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(entorno.container, { allowGlobalContext: false }),
      ),
      ProfesoresModule,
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
  await vaciarTablas(entorno.orm);
  const em = entorno.orm.em.fork();
  const permiso = conAlta(
    Permiso.crear({ nombre: NOMBRES_PERMISO.PROFESOR_CREAR }),
  );
  const rolAdmin = conAlta(
    Rol.crear({ nombre: NOMBRES_ROL.ADMINISTRADOR, permisos: [permiso] }),
  );
  const rolAlumno = conAlta(Rol.crear({ nombre: NOMBRES_ROL.ALUMNO }));
  const rolProfesor = conAlta(Rol.crear({ nombre: NOMBRES_ROL.PROFESOR }));
  const admin = conAlta(
    Usuario.crear({ email: ADMIN_EMAIL, rol: rolAdmin, passwordHash }),
  );
  const cuentaAlumno = conAlta(
    Usuario.crear({ email: ALUMNO_EMAIL, rol: rolAlumno, passwordHash }),
  );
  const alumno = conAlta(
    Alumno.crear({
      ...datos,
      numeroDocumento: ALUMNO_DOCUMENTO,
      usuario: cuentaAlumno,
      fechaIngreso: FECHA_SEED,
    }),
  );

  em.persist([
    permiso,
    rolAdmin,
    rolAlumno,
    rolProfesor,
    admin,
    cuentaAlumno,
    alumno,
  ]);
  await em.flush();
  administradorId = admin.id;
});

afterAll(async () => {
  try {
    await app?.close();
  } finally {
    if (entorno) await cerrarPostgres(entorno);
  }
});

function conAlta<T extends { createdAt: Date }>(entidad: T): T {
  entidad.createdAt = FECHA_SEED;
  return entidad;
}

async function autenticar(email = ADMIN_EMAIL) {
  const cliente = request.agent(app.getHttpServer());
  await cliente.post(LOGIN).send({ email, password: CLAVE }).expect(200);
  return cliente;
}

it('[PROF-ALTA-01] confirma el alta con la fecha actual y permite iniciar sesión con el documento', async () => {
  const cliente = await autenticar();
  const antes = Date.now();
  const respuesta = await cliente
    .post(ALTA)
    .send({
      ...datos,
      numeroDocumento: ' 0123456 ',
      email: ' ANA@gym.test ',
    })
    .expect(201);

  const em = entorno.orm.em.fork();
  const profesor = await em.findOneOrFail(
    Profesor,
    { numeroDocumento: datos.numeroDocumento },
    {
      populate: ['usuario.rol'],
    },
  );
  expect(respuesta.body).toEqual({
    id: profesor.id,
    mensaje: 'El profesor fue registrado correctamente.',
  });
  expect(profesor).toMatchObject({
    nombre: datos.nombre,
    numeroTelefono: datos.numeroTelefono,
    activo: true,
    fechaNacimiento: datos.fechaNacimiento,
    createdById: administradorId,
  });
  expect(profesor.fechaIngreso.getTime()).toBeGreaterThanOrEqual(antes);
  expect(profesor.fechaIngreso.getTime()).toBeLessThanOrEqual(Date.now());
  expect(profesor.createdAt).toEqual(profesor.fechaIngreso);
  expect(profesor.usuario).toMatchObject({
    email: datos.email,
    createdById: administradorId,
    createdAt: profesor.createdAt,
    rol: { nombre: NOMBRES_ROL.PROFESOR },
  });
  expect(profesor.usuario.passwordHash).not.toBe(datos.numeroDocumento);

  const login = await request(app.getHttpServer())
    .post(LOGIN)
    .send({
      email: datos.email,
      password: datos.numeroDocumento,
    })
    .expect(200);
  expect(login.body).toMatchObject({
    email: datos.email,
    rol: NOMBRES_ROL.PROFESOR,
  });
});

it('[PROF-ALTA-01] conserva la fecha y hora indicadas en el alta', async () => {
  const cliente = await autenticar();
  const numeroDocumento = '00123456';
  await cliente
    .post(ALTA)
    .send({
      ...datos,
      numeroDocumento,
      fechaIngreso: '2026-12-04T15:30:00-03:00',
    })
    .expect(201);

  const profesor = await entorno.orm.em.fork().findOneOrFail(Profesor, {
    numeroDocumento,
  });
  expect(profesor.fechaIngreso.toISOString()).toBe('2026-12-04T18:30:00.000Z');
  expect(profesor.activo).toBe(true);
});

async function comprobarQueNoSeCreoElProfesor() {
  const em = entorno.orm.em.fork();
  expect(await em.count(Profesor, {}, { filters: false })).toBe(0);
  expect(
    await em.count(Usuario, { email: datos.email }, { filters: false }),
  ).toBe(0);
}

it.each(Object.keys(datos))(
  '[PROF-ALTA-02] rechaza el alta si falta %s',
  async (campo) => {
    const cliente = await autenticar();
    const respuesta = await cliente
      .post(ALTA)
      .send({ ...datos, [campo]: undefined })
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo })]),
    );
    await comprobarQueNoSeCreoElProfesor();
  },
);

async function prepararProfesorExistente(dadoDeBaja: boolean) {
  const em = entorno.orm.em.fork();
  const rol = await em.findOneOrFail(Rol, { nombre: NOMBRES_ROL.PROFESOR });
  const usuario = conAlta(
    Usuario.crear({ email: datos.email, rol, passwordHash }),
  );
  const profesor = conAlta(
    Profesor.crear({ ...datos, fechaIngreso: FECHA_SEED, usuario }),
  );

  if (dadoDeBaja) {
    profesor.darDeBaja();
    profesor.deletedAt = FECHA_SEED;
    profesor.deletedById = administradorId;
    usuario.deletedAt = FECHA_SEED;
    usuario.deletedById = administradorId;
  }

  em.persist([usuario, profesor]);
  await em.flush();
  return profesor;
}

it.each([
  {
    titular: 'un Alumno activo',
    email: ALUMNO_EMAIL,
    preparar: async () => undefined,
  },
  {
    titular: 'un Profesor activo',
    email: datos.email,
    preparar: () => prepararProfesorExistente(false),
  },
  {
    titular: 'un usuario dado de baja',
    email: datos.email,
    preparar: () => prepararProfesorExistente(true),
  },
])(
  '[PROF-ALTA-03] rechaza el email de $titular',
  async ({ email, preparar }) => {
    await preparar();
    const cliente = await autenticar();
    const em = entorno.orm.em.fork();
    const existente = await em.findOneOrFail(
      Usuario,
      { email },
      { filters: false },
    );
    const numeroDocumento = '00000042';
    const respuesta = await cliente
      .post(ALTA)
      .send({ ...datos, numeroDocumento, email: ` ${email.toUpperCase()} ` })
      .expect(409);

    expect(respuesta.body.code).toBe('USUARIO_DUPLICADO');
    expect(
      await em.count(Usuario, { email, id: existente.id }, { filters: false }),
    ).toBe(1);
    expect(
      await em.count(Profesor, { numeroDocumento }, { filters: false }),
    ).toBe(0);
  },
);

it.each([
  { estado: 'activo', dadoDeBaja: false },
  { estado: 'dado de baja', dadoDeBaja: true },
])(
  '[PROF-ALTA-04][RN-25] rechaza el documento de un profesor $estado',
  async ({ dadoDeBaja }) => {
    const profesor = await prepararProfesorExistente(dadoDeBaja);
    const cliente = await autenticar();
    const em = entorno.orm.em.fork();
    const email = 'libre@gym.test';
    const respuesta = await cliente
      .post(ALTA)
      .send({ ...datos, numeroDocumento: ` ${datos.numeroDocumento} `, email })
      .expect(409);

    expect(respuesta.body.code).toBe('PROFESOR_DOCUMENTO_DUPLICADO');
    expect(await em.count(Usuario, { email }, { filters: false })).toBe(0);
    expect(
      await em.count(
        Profesor,
        { numeroDocumento: datos.numeroDocumento },
        { filters: false },
      ),
    ).toBe(1);
    expect(
      await em.count(Profesor, { id: profesor.id }, { filters: false }),
    ).toBe(1);

    const repositorio = new MikroOrmProfesorRepository(
      em.getRepository(Profesor),
    );
    await expect(
      repositorio.existsByNumeroDocumentoIncluyendoBaja(
        profesor.numeroDocumento,
        profesor.id,
      ),
    ).resolves.toBe(false);
  },
);

it('[PROF-ALTA-05][RN-25] admite el documento registrado solamente por un alumno', async () => {
  const cliente = await autenticar();
  const em = entorno.orm.em.fork();
  const alumno = await em.findOneOrFail(Alumno, {
    numeroDocumento: ALUMNO_DOCUMENTO,
  });
  await cliente
    .post(ALTA)
    .send({ ...datos, numeroDocumento: ALUMNO_DOCUMENTO })
    .expect(201);
  expect(
    await em.count(Alumno, { id: alumno.id, usuario: alumno.usuario.id }),
  ).toBe(1);
  expect(await em.count(Profesor, { numeroDocumento: ALUMNO_DOCUMENTO })).toBe(
    1,
  );
});

it.each([
  {
    solicitante: 'sin sesión',
    codigo: 401,
    abrir: async () => request(app.getHttpServer()),
  },
  {
    solicitante: 'sin permiso',
    codigo: 403,
    abrir: () => autenticar(ALUMNO_EMAIL),
  },
])(
  '[PROF-ALTA-06] impide el alta a un solicitante $solicitante',
  async ({ codigo, abrir }) => {
    const cliente = await abrir();
    await cliente.post(ALTA).send(datos).expect(codigo);
    await comprobarQueNoSeCreoElProfesor();
  },
);

it.each([
  { campo: 'email', entrada: { email: 'invalido' } },
  { campo: 'fechaNacimiento', entrada: { fechaNacimiento: '2026-02-29' } },
  { campo: 'fechaIngreso', entrada: { fechaIngreso: null } },
  { campo: 'activo', entrada: { activo: false } },
  { campo: 'numeroDocumento', entrada: { numeroDocumento: '123456' } },
  { campo: 'numeroDocumento', entrada: { numeroDocumento: '123456789' } },
  { campo: 'numeroDocumento', entrada: { numeroDocumento: '12A45678' } },
  { campo: 'numeroDocumento', entrada: { numeroDocumento: '12.345.678' } },
  { campo: 'numeroDocumento', entrada: { numeroDocumento: 12345678 } },
])(
  '[PROF-ALTA-07] rechaza un valor inválido en $campo ($entrada)',
  async ({ campo, entrada }) => {
    const cliente = await autenticar();
    const respuesta = await cliente
      .post(ALTA)
      .send({ ...datos, ...entrada })
      .expect(400);
    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo })]),
    );
    await comprobarQueNoSeCreoElProfesor();
  },
);

it('[PROF-ALTA-08] revierte el usuario si PostgreSQL rechaza la escritura del perfil', async () => {
  const cliente = await autenticar();
  const em = entorno.orm.em.fork();
  await em.execute(
    "alter table profesor add constraint profesor_test_rechaza_alta check (nombre <> 'Ana Pérez')",
  );

  try {
    const respuesta = await cliente.post(ALTA).send(datos).expect(500);
    expect(respuesta.body.code).toBe('ERROR_INTERNO');
    expect(
      await em.count(Usuario, { email: datos.email }, { filters: false }),
    ).toBe(0);
    expect(await em.count(Profesor, {}, { filters: false })).toBe(0);
  } finally {
    await em.execute(
      'alter table profesor drop constraint profesor_test_rechaza_alta',
    );
  }
});

it.each([
  {
    caso: '[PROF-ALTA-03]',
    dato: 'email',
    alternativos: { numeroDocumento: '00000042' },
    codigo: 'USUARIO_DUPLICADO',
  },
  {
    caso: '[PROF-ALTA-04][RN-25]',
    dato: 'documento',
    alternativos: { email: 'otra@gym.test' },
    codigo: 'PROFESOR_DOCUMENTO_DUPLICADO',
  },
])(
  '$caso rechaza el alta que pierde el conflicto de $dato al guardar',
  async ({ alternativos, codigo }) => {
    const cliente = await autenticar();
    const repositorio =
      app.get<MikroOrmProfesorRepository>(PROFESOR_REPOSITORY);
    const guardar = repositorio.createWithUsuario.bind(repositorio);
    const ambasPreparadas = deferred();
    let preparadas = 0;
    // Las dos peticiones pasan la validación previa antes de escribir.
    const barrera = vi
      .spyOn(repositorio, 'createWithUsuario')
      .mockImplementation(async (profesor) => {
        if (++preparadas === 2) ambasPreparadas.resolve();
        await ambasPreparadas.promise;
        await guardar(profesor);
      });

    try {
      const respuestas = await Promise.all([
        cliente.post(ALTA).send(datos).timeout(8000),
        cliente
          .post(ALTA)
          .send({ ...datos, ...alternativos })
          .timeout(8000),
      ]);
      expect(respuestas.map(({ status }) => status)).toEqual(
        expect.arrayContaining([201, 409]),
      );
      expect(respuestas.find(({ status }) => status === 409)?.body.code).toBe(
        codigo,
      );
    } finally {
      barrera.mockRestore();
      ambasPreparadas.resolve();
    }

    const em = entorno.orm.em.fork();
    const profesores = await em.findAll(Profesor);
    const usuarios = await em.find(Usuario, {
      rol: { nombre: NOMBRES_ROL.PROFESOR },
    });
    expect(profesores).toHaveLength(1);
    expect(usuarios).toHaveLength(1);
    expect(profesores[0]?.usuarioId).toBe(usuarios[0]?.id);
  },
  15_000,
);
