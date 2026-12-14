import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import type { EntornoPostgres } from '../support/postgres.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';

const CLAVE = '30123456';

describe('HU 14 — Inicio de sesión', () => {
  let entorno: EntornoPostgres | undefined;
  let app: INestApplication | undefined;
  let passwordHash: string;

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
      if (entorno) {
        await cerrarPostgres(entorno);
      }
    }
  });

  function baseDeDatos(): EntornoPostgres['orm'] {
    if (!entorno) throw new Error('PostgreSQL no está inicializado');
    return entorno.orm;
  }

  function cliente() {
    if (!app) throw new Error('La aplicación no está inicializada');
    return request.agent(app.getHttpServer());
  }

  async function crearCuenta(nombreRol: string): Promise<Usuario> {
    const em = baseDeDatos().em.fork();
    const rol = Rol.crear({ nombre: nombreRol, permisos: [] });
    rol.createdAt = new Date();
    const usuario = Usuario.crear({
      email: `${nombreRol.toLowerCase()}@gym.com`,
      passwordHash,
      rol,
    });
    usuario.createdAt = rol.createdAt;

    em.persist(usuario);
    await em.flush();
    return usuario;
  }

  function esperarCredencialesInvalidas(respuesta: request.Response): void {
    expect(respuesta.body).toEqual({
      statusCode: 401,
      code: 'CREDENCIALES_INVALIDAS',
      message: 'El email o la contraseña no son correctos.',
      requestId: expect.any(String),
    });
    expect(respuesta.headers).not.toHaveProperty('set-cookie');
  }

  it('[AUTH-LOGIN-01] autentica al usuario y establece las cookies de sesión', async () => {
    const alumno = await crearCuenta('Alumno');
    const sesion = cliente();

    const respuesta = await sesion
      .post('/api/auth/login')
      .send({ email: alumno.email, password: CLAVE })
      .expect(200);

    expect(respuesta.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^access=[^;]+/),
        expect.stringMatching(/^refresh=[^;]+/),
      ]),
    );
    const identidad = {
      id: alumno.id,
      email: alumno.email,
      rol: 'Alumno',
      permisos: [],
    };
    expect(respuesta.body).toEqual(identidad);
    await sesion.get('/api/auth/me').expect(200, identidad);
  });

  it('[AUTH-LOGIN-02] devuelve el mismo error genérico si falla el email o la contraseña', async () => {
    const alumno = await crearCuenta('Alumno');

    for (const credenciales of [
      { email: alumno.email, password: '00000000' },
      { email: 'no-registrado@gym.com', password: CLAVE },
    ]) {
      const respuesta = await cliente()
        .post('/api/auth/login')
        .send(credenciales)
        .expect(401);
      esperarCredencialesInvalidas(respuesta);
    }
  });

  it.each(['Alumno', 'Profesor'])(
    '[AUTH-LOGIN-03][RN-34] rechaza a un %s dado de baja con credenciales correctas',
    async (nombreRol) => {
      const usuario = await crearCuenta(nombreRol);
      const administrador = await crearCuenta('Administrador');
      const credenciales = { email: usuario.email, password: CLAVE };
      await cliente().post('/api/auth/login').send(credenciales).expect(200);

      const em = baseDeDatos().em.fork();
      const cuenta = await em.findOneOrFail(Usuario, usuario.id);
      cuenta.deletedAt = new Date();
      cuenta.deletedById = administrador.id;
      cuenta.updatedAt = cuenta.deletedAt;
      cuenta.updatedById = administrador.id;
      await em.flush();

      const respuesta = await cliente()
        .post('/api/auth/login')
        .send(credenciales)
        .expect(401);
      esperarCredencialesInvalidas(respuesta);
    },
  );

  it('[AUTH-LOGIN-04] devuelve 401 sin datos protegidos cuando no hay sesión', async () => {
    await crearCuenta('Alumno');

    const respuesta = await cliente().get('/api/roles').expect(401);

    expect(respuesta.body).toEqual({
      statusCode: 401,
      code: 'SESION_INVALIDA',
      message: 'La operación requiere una sesión válida.',
      requestId: expect.any(String),
    });
  });

  it('[AUTH-LOGIN-05] devuelve 403 al alumno autenticado y no crea el rol', async () => {
    const alumno = await crearCuenta('Alumno');
    const sesion = cliente();
    const nombre = 'Entrenador';
    await sesion
      .post('/api/auth/login')
      .send({ email: alumno.email, password: CLAVE })
      .expect(200);

    const respuesta = await sesion
      .post('/api/roles')
      .send({ nombre })
      .expect(403);

    expect(respuesta.body.code).toBe('SIN_PERMISO');
    await expect(
      baseDeDatos().em.fork().count(Rol, { nombre }, { filters: false }),
    ).resolves.toBe(0);
  });
});
