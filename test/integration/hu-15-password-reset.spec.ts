import { deferred } from '../support/deferred.js';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  MAIL_SENDER,
  type IMailSender,
} from '../../src/common/application/mail/mail-sender.interface.js';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
  type EntornoPostgres,
} from '../support/postgres.js';

const oldPassword = 'old-example-password';
const newPassword = 'new-example-password';
const requestPath = '/api/auth/password-reset/request';
const confirmPath = '/api/auth/password-reset/confirm';
const accepted = {
  message:
    'Si el email corresponde a una cuenta habilitada, recibirás un enlace para restaurar tu contraseña.',
};

describe('HU 15 — Restauración de contraseña', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication;
  let initialHash: string;
  let nextEmail = 0;
  const send = vi.fn<IMailSender['send']>();

  beforeAll(async () => {
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    initialHash = await new Argon2PasswordHasher().hash(oldPassword);
    const modulo = await Test.createTestingModule({
      imports: [
        MikroOrmModule.forRoot(
          configuracionOrm(entorno.container, { allowGlobalContext: false }),
        ),
        AuthModule,
      ],
      providers: [{ provide: APP_FILTER, useClass: GlobalExceptionFilter }],
    })
      .overrideProvider(MAIL_SENDER)
      .useValue({ send })
      .compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(crearValidationPipe());
    app.setGlobalPrefix('api');
    await app.init();
  }, 180_000);

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      if (entorno) await cerrarPostgres(entorno);
    }
  });

  beforeEach(async () => {
    send.mockReset().mockResolvedValue(undefined);
    await vaciarTablas(entorno.orm);
  });

  function client() {
    return request(app.getHttpServer());
  }

  async function createAccount(): Promise<Usuario> {
    const em = entorno.orm.em.fork();
    const rol = Rol.crear({ nombre: 'Alumno', permisos: [] });
    rol.createdAt = new Date('2026-10-01T10:00:00Z');
    const usuario = Usuario.crear({
      email: `restauracion-${++nextEmail}@gym.example`,
      passwordHash: initialHash,
      rol,
    });
    usuario.createdAt = rol.createdAt;
    em.persist(usuario);
    await em.flush();
    return usuario;
  }

  async function issueLink(email: string): Promise<string> {
    await client().post(requestPath).send({ email }).expect(202, accepted);
    const mail = await vi.waitFor(() => {
      const match = send.mock.calls.findLast(
        ([item]) => item.to === email.toLowerCase(),
      );
      expect(match).toBeDefined();
      return match?.[0];
    });
    const link = mail?.text.match(/https?:\/\/\S+/)?.[0];
    if (!link) throw new Error('Missing reset link in mail fixture');
    const token = new URL(link).searchParams.get('token');
    if (!token) throw new Error('Missing reset token in mail fixture');
    expect(mail?.text).toContain('20 minutos');
    return token;
  }

  it('cambia la contraseña sin iniciar sesión, consume el enlace y registra al usuario', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email.toUpperCase());
    const emitido = await entorno.orm.em
      .fork()
      .findOneOrFail(Usuario, usuario.id);
    expect(emitido).toMatchObject({
      passwordHash: initialHash,
      updatedAt: null,
      updatedById: null,
    });
    expect(emitido.tokenRestauracionHash).toMatch(/^[a-f0-9]{64}$/);
    expect(emitido.tokenRestauracionHash).not.toBe(token);
    expect(emitido.tokenRestauracionVenceEn!.getTime()).toBeGreaterThan(
      Date.now() + 1_190_000,
    );

    const weak = await client()
      .post(confirmPath)
      .send({ token, newPassword: 'corta' })
      .expect(400);
    expect(weak.body).toMatchObject({ code: 'CREDENCIAL_DEBIL' });
    const response = await client()
      .post(confirmPath)
      .send({ token, newPassword })
      .expect(204);
    expect(response.headers).not.toHaveProperty('set-cookie');
    expect(response.text).toBe('');

    const confirmado = await entorno.orm.em
      .fork()
      .findOneOrFail(Usuario, usuario.id);
    expect(confirmado).toMatchObject({
      tokenRestauracionHash: null,
      tokenRestauracionVenceEn: null,
      updatedById: usuario.id,
      updatedAt: expect.any(Date),
      createdAt: usuario.createdAt,
      deletedAt: null,
      deletedById: null,
    });
    expect(confirmado.passwordHash).not.toBe(initialHash);

    const replay = await client()
      .post(confirmPath)
      .send({ token, newPassword: oldPassword })
      .expect(400);
    expect(replay.body).toMatchObject({ code: 'TOKEN_RESTAURACION_INVALIDO' });
    await client()
      .post('/api/auth/login')
      .send({ email: usuario.email, password: oldPassword })
      .expect(401);
    await client()
      .post('/api/auth/login')
      .send({ email: usuario.email, password: newPassword })
      .expect(200);
  });

  it('responde igual sin esperar SMTP y no emite para ausentes ni dados de baja', async () => {
    const usuario = await createAccount();
    const inhabilitado = await createAccountWithInactiveIdentity(usuario.rol);
    const gate = deferred();
    send.mockImplementation(() => gate.promise);
    try {
      await client()
        .post(requestPath)
        .send({ email: usuario.email })
        .timeout(1500)
        .expect(202, accepted);
      await client()
        .post(requestPath)
        .send({ email: 'ausente@gym.example' })
        .expect(202, accepted);
      await client()
        .post(requestPath)
        .send({ email: inhabilitado.email })
        .expect(202, accepted);
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
      expect(send.mock.calls[0]?.[0].to).toBe(usuario.email);
    } finally {
      gate.reject(new Error('fixture SMTP failure'));
      await gate.promise.catch(() => undefined);
    }
  });

  it('rechaza entradas fuera del contrato sin aceptar un actor del cliente', async () => {
    await client().post(requestPath).send({ email: 'sin-arroba' }).expect(400);
    const response = await client()
      .post(confirmPath)
      .send({
        token: 'A'.repeat(43),
        newPassword,
        actorId: 123,
      })
      .expect(400);
    expect(response.body).toMatchObject({
      code: 'SOLICITUD_INVALIDA',
      errores: expect.arrayContaining([
        expect.objectContaining({ campo: 'actorId' }),
      ]),
    });
    expect(response.text).not.toContain(newPassword);
  });

  async function createAccountWithInactiveIdentity(rol: Rol): Promise<Usuario> {
    const em = entorno.orm.em.fork();
    const usuario = Usuario.crear({
      email: `restauracion-${++nextEmail}@gym.example`,
      passwordHash: initialHash,
      rol: em.getReference(Rol, rol.id),
    });
    usuario.createdAt = new Date('2026-10-01T10:00:00Z');
    usuario.deletedAt = new Date('2026-10-02T10:00:00Z');
    usuario.deletedById = 1;
    em.persist(usuario);
    await em.flush();
    return usuario;
  }
});
