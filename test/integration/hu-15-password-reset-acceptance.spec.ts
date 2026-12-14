import { createHash } from 'node:crypto';
import { LockMode } from '@mikro-orm/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request, { type Response } from 'supertest';
import {
  afterAll,
  afterEach,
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
import {
  PASSWORD_RESET_DISPATCHER,
  type IPasswordResetDispatcher,
} from '../../src/modules/auth/application/services/password-reset-dispatcher.interface.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
  type EntornoPostgres,
} from '../support/postgres.js';

const requestPath = '/api/auth/password-reset/request';
const confirmPath = '/api/auth/password-reset/confirm';
const accepted = {
  message:
    'Si el email corresponde a una cuenta habilitada, recibirás un enlace para restaurar tu contraseña.',
};
const oldPassword = 'clave-anterior';
const newPassword = 'clave-nueva';
const issuedAt = Date.parse('2026-10-03T10:00:00Z');
const ttlVariable = 'AUTH_RESTORACION_TTL_SEGUNDOS';
const accountEmail = 'alumno@gym.example';

function snapshot(usuario: Usuario) {
  return {
    passwordHash: usuario.passwordHash,
    createdAt: usuario.createdAt,
    createdById: usuario.createdById,
    updatedAt: usuario.updatedAt,
    updatedById: usuario.updatedById,
    deletedAt: usuario.deletedAt,
    deletedById: usuario.deletedById,
    tokenRestauracionHash: usuario.tokenRestauracionHash,
    tokenRestauracionVenceEn: usuario.tokenRestauracionVenceEn,
  };
}

function expectInvalidToken(response: Response) {
  expect(response.status).toBe(400);
  expect(response.body).toMatchObject({
    statusCode: 400,
    code: 'TOKEN_RESTAURACION_INVALIDO',
    message: 'El enlace de restauración no es válido.',
  });
}

function expectInvalidField(response: Response, campo: string) {
  expect(response.status).toBe(400);
  expect(response.body).toMatchObject({
    statusCode: 400,
    code: 'SOLICITUD_INVALIDA',
    errores: expect.arrayContaining([expect.objectContaining({ campo })]),
  });
}

describe('[HU 15] Casos de aceptación HTTP de restauración de contraseña', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication | undefined;
  let initialHash: string;
  const hasher = new Argon2PasswordHasher();
  const send = vi.fn<IMailSender['send']>();
  const completions: Promise<void>[] = [];

  beforeAll(async () => {
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    initialHash = await hasher.hash(oldPassword);
  }, 180_000);

  beforeEach(async () => {
    vi.spyOn(Date, 'now').mockReturnValue(issuedAt);
    send.mockReset().mockResolvedValue(undefined);
    await vaciarTablas(entorno.orm);
    await startApp();
  });

  afterEach(async () => {
    try {
      await app?.close();
    } finally {
      app = undefined;
      completions.length = 0;
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    }
  });

  afterAll(async () => {
    if (entorno) await cerrarPostgres(entorno);
  });

  async function startApp() {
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
    app = modulo.createNestApplication({ logger: false });
    app.useGlobalPipes(crearValidationPipe());
    app.setGlobalPrefix('api');

    // Se espera el trabajo real del dispatcher antes de afirmar que no hubo correo.
    const dispatcher = app.get<IPasswordResetDispatcher>(
      PASSWORD_RESET_DISPATCHER,
    );
    const schedule = dispatcher.schedule.bind(dispatcher);
    vi.spyOn(dispatcher, 'schedule').mockImplementation(
      (email, origin, task) => {
        const completed = deferred();
        completions.push(completed.promise);
        schedule(email, origin, async () => {
          try {
            await task();
          } finally {
            completed.resolve();
          }
        });
      },
    );

    await app.init();
  }

  function client() {
    if (!app) throw new Error('Missing Nest application');
    return request(app.getHttpServer());
  }

  function confirm(token: string, password = newPassword) {
    return client().post(confirmPath).send({ token, newPassword: password });
  }

  function login(email: string, password: string) {
    return client().post('/api/auth/login').send({ email, password });
  }

  async function createAccount(
    email = accountEmail,
    rolNombre: 'Alumno' | 'Profesor' = 'Alumno',
  ) {
    const em = entorno.orm.em.fork();
    const rol =
      (await em.findOne(Rol, { nombre: rolNombre })) ??
      Rol.crear({ nombre: rolNombre, permisos: [] });
    rol.createdAt = new Date('2026-10-01T10:00:00Z');
    let actor = await em.findOne(Usuario, { email: 'actor@gym.example' });
    if (!actor) {
      actor = Usuario.crear({
        email: 'actor@gym.example',
        passwordHash: initialHash,
        rol,
      });
      actor.createdAt = rol.createdAt;
      em.persist(actor);
      await em.flush();
    }

    const usuario = Usuario.crear({ email, passwordHash: initialHash, rol });
    usuario.createdAt = rol.createdAt;
    usuario.createdById = actor.id;
    usuario.updatedAt = new Date('2026-10-02T10:00:00Z');
    usuario.updatedById = actor.id;
    em.persist(usuario);
    await em.flush();
    return usuario;
  }

  async function retire(usuario: Usuario, target: 'usuario' | 'rol') {
    const em = entorno.orm.em.fork();
    const entity =
      target === 'usuario'
        ? await em.findOneOrFail(Usuario, usuario.id)
        : await em.findOneOrFail(Rol, usuario.rolId);
    entity.deletedAt = new Date(Date.now());
    entity.deletedById = usuario.id;
    entity.updatedAt = entity.deletedAt;
    entity.updatedById = usuario.id;
    await em.flush();
  }

  function readAccount(id: number) {
    return entorno.orm.em.fork().findOneOrFail(Usuario, id, { filters: false });
  }

  async function waitForJobs(count: number) {
    expect(completions).toHaveLength(count);
    let finished = false;
    void Promise.all(completions).then(() => {
      finished = true;
    });
    await vi.waitFor(() => expect(finished).toBe(true), { timeout: 3_000 });
  }

  async function issueLink(email: string, lifetime = '20 minutos') {
    const count = completions.length;
    await client().post(requestPath).send({ email }).expect(202, accepted);
    await waitForJobs(count + 1);
    const mail = send.mock.calls.at(-1)?.[0];
    expect(mail?.to).toBe(email);
    expect(mail?.text).toContain(
      `El enlace vence ${lifetime} después de su emisión.`,
    );
    const link = mail?.text.match(/https:\/\/\S+/u)?.[0];
    const token = link && new URL(link).searchParams.get('token');
    if (!token) throw new Error('Missing reset link in mail fixture');
    return token;
  }

  function expectIssued(
    persisted: Usuario,
    previous: Usuario,
    token: string,
    ttlSeconds = 1200,
  ) {
    expect(snapshot(persisted)).toEqual({
      ...snapshot(previous),
      tokenRestauracionHash: createHash('sha256').update(token).digest('hex'),
      tokenRestauracionVenceEn: new Date(Date.now() + ttlSeconds * 1000),
    });
  }

  async function expectRestored(previous: Usuario, password: string) {
    const persisted = await readAccount(previous.id);
    expect(snapshot(persisted)).toEqual({
      ...snapshot(previous),
      passwordHash: expect.any(String),
      tokenRestauracionHash: null,
      tokenRestauracionVenceEn: null,
      updatedAt: new Date(Date.now()),
      updatedById: previous.id,
    });
    expect(persisted.passwordHash).not.toBe(password);
    await expect(hasher.verify(persisted.passwordHash, password)).resolves.toBe(
      true,
    );
    return persisted;
  }

  it('[AUTH-RESET-01] emite el enlace por 20 minutos y conserva contraseña y auditoría', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email);
    expect(send).toHaveBeenCalledTimes(1);
    expectIssued(await readAccount(usuario.id), usuario, token);
  });

  it('[AUTH-RESET-02] responde igual para las cuatro cuentas y solo emite para la habilitada', async () => {
    const activa = await createAccount();
    const bajaUsuario = await createAccount('cuenta-baja@gym.example');
    const bajaRol = await createAccount('rol-baja@gym.example', 'Profesor');
    await retire(bajaUsuario, 'usuario');
    await retire(bajaRol, 'rol');
    const before = await Promise.all([
      readAccount(bajaUsuario.id),
      readAccount(bajaRol.id),
    ]);

    const token = await issueLink(activa.email);
    for (const email of [
      'no-registrado@gym.example',
      bajaUsuario.email,
      bajaRol.email,
    ]) {
      await client().post(requestPath).send({ email }).expect(202, accepted);
    }
    await waitForJobs(4);

    expect(send.mock.calls.map(([mail]) => mail.to)).toEqual([activa.email]);
    expectIssued(await readAccount(activa.id), activa, token);
    for (const usuario of before) {
      expect(snapshot(await readAccount(usuario.id))).toEqual(
        snapshot(usuario),
      );
    }
  });

  it.each([
    ['email ausente', {}, 'email'],
    ['email vacío', { email: '' }, 'email'],
    ['email sin formato', { email: 'sin-arroba' }, 'email'],
    ['email numérico', { email: 1234 }, 'email'],
    ['propiedad adicional', { email: accountEmail, extra: true }, 'extra'],
  ] as const)(
    '[AUTH-RESET-03] rechaza %s sin emitir un enlace',
    async (_name, body, campo) => {
      const usuario = await createAccount();
      const response = await client().post(requestPath).send(body);

      expectInvalidField(response, campo);
      expect(completions).toHaveLength(0);
      expect(send).not.toHaveBeenCalled();
      expect(snapshot(await readAccount(usuario.id))).toEqual(
        snapshot(usuario),
      );
    },
  );

  it.each(['demora', 'fallo'] as const)(
    '[AUTH-RESET-04] no espera SMTP ni cambia credenciales ante %s',
    async (mode) => {
      const usuario = await createAccount();
      const gate = deferred();
      send.mockImplementation(() => gate.promise);

      try {
        await client()
          .post(requestPath)
          .send({ email: usuario.email })
          .timeout(3_000)
          .expect(202, accepted);
        await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
        await client()
          .post(requestPath)
          .send({ email: 'no-registrado@gym.example' })
          .expect(202, accepted);
      } finally {
        if (mode === 'fallo' && send.mock.calls.length > 0) {
          gate.reject(new Error('Fallo SMTP de prueba'));
        } else {
          gate.resolve();
        }
      }

      await waitForJobs(2);
      expect(send.mock.calls.map(([mail]) => mail.to)).toEqual([usuario.email]);
      const persisted = await readAccount(usuario.id);
      expect(snapshot(persisted)).toEqual({
        ...snapshot(usuario),
        tokenRestauracionHash: expect.stringMatching(/^[0-9a-f]{64}$/u),
        tokenRestauracionVenceEn: new Date(issuedAt + 1_200_000),
      });
    },
  );

  it('[AUTH-RESET-05] reemplaza enlace y vencimiento sin modificar contraseña ni auditoría', async () => {
    const usuario = await createAccount();
    const oldToken = await issueLink(usuario.email);
    expectIssued(await readAccount(usuario.id), usuario, oldToken);

    vi.mocked(Date.now).mockReturnValue(issuedAt + 60_000);
    const newToken = await issueLink(usuario.email);
    expect(newToken).not.toBe(oldToken);
    expect(send).toHaveBeenCalledTimes(2);
    const before = await readAccount(usuario.id);
    expectIssued(before, usuario, newToken);

    expectInvalidToken(await confirm(oldToken));
    expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));

    await confirm(newToken).expect(204);
    await expectRestored(usuario, newPassword);
  });

  it.each([
    ['en el instante exacto del vencimiento', 0],
    ['después del vencimiento', 1],
  ] as const)(
    '[AUTH-RESET-06] rechaza una confirmación %s',
    async (_name, elapsed) => {
      const usuario = await createAccount();
      const token = await issueLink(usuario.email);
      const before = await readAccount(usuario.id);
      expectIssued(before, usuario, token);

      vi.mocked(Date.now).mockReturnValue(issuedAt + 1_200_000 + elapsed);
      expectInvalidToken(await confirm(token));
      expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));
    },
  );

  it('[AUTH-RESET-08] restaura, consume y audita sin iniciar sesión automáticamente', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email);
    vi.mocked(Date.now).mockReturnValue(issuedAt + 60_000);

    const response = await confirm(token).expect(204);
    expect(response.text).toBe('');
    expect(response.headers).not.toHaveProperty('set-cookie');
    await expectRestored(usuario, newPassword);
    await login(usuario.email, oldPassword).expect(401);
    const authenticated = await login(usuario.email, newPassword).expect(200);
    expect(authenticated.headers['set-cookie']).toBeDefined();
  });

  it.each(['desconocido', 'con formato inválido', 'ya consumido'] as const)(
    '[AUTH-RESET-09] devuelve el error genérico para un token %s',
    async (variant) => {
      const usuario = await createAccount();
      const token = await issueLink(usuario.email);
      let rejected =
        variant === 'desconocido'
          ? `${token.startsWith('A') ? 'B' : 'A'}${token.slice(1)}`
          : 'no-es-un-token';
      if (variant === 'ya consumido') {
        await confirm(token).expect(204);
        rejected = token;
      }
      const before = await readAccount(usuario.id);

      expectInvalidToken(await confirm(rejected, 'otra-clave'));
      expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));
    },
  );

  it.each(['usuario', 'rol'] as const)(
    '[AUTH-RESET-10] rechaza el enlace tras dar de baja %s',
    async (target) => {
      const usuario = await createAccount();
      const token = await issueLink(usuario.email);
      await retire(usuario, target);
      const before = await readAccount(usuario.id);

      expectInvalidToken(await confirm(token));
      expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));
    },
  );

  it('[AUTH-RESET-11] conserva el enlace tras siete caracteres y acepta ocho', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email);
    const before = await readAccount(usuario.id);

    const response = await confirm(token, '1234567').expect(400);
    expect(response.body).toMatchObject({ code: 'CREDENCIAL_DEBIL' });
    expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));

    const password = '12345678';
    await confirm(token, password).expect(204);
    await expectRestored(usuario, password);
  });

  it.each([
    ['token ausente', { token: undefined }, 'token'],
    ['token vacío', { token: '' }, 'token'],
    ['token no textual', { token: 1234 }, 'token'],
    ['contraseña ausente', { newPassword: undefined }, 'newPassword'],
    ['contraseña vacía', { newPassword: '' }, 'newPassword'],
    ['contraseña no textual', { newPassword: 1234 }, 'newPassword'],
    ['actor adicional', { actorId: 1234 }, 'actorId'],
  ] as const)(
    '[AUTH-RESET-12] rechaza %s sin consumir el enlace',
    async (_name, invalid, campo) => {
      const usuario = await createAccount();
      const token = await issueLink(usuario.email);
      const before = await readAccount(usuario.id);

      const response = await client()
        .post(confirmPath)
        .send({ token, newPassword, ...invalid });
      expectInvalidField(response, campo);
      expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));
    },
  );

  it('[AUTH-RESET-13] deja vigente solo la contraseña de la confirmación concurrente ganadora', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email);
    vi.mocked(Date.now).mockReturnValue(issuedAt + 60_000);
    const passwords = [newPassword, 'otra-clave'];
    const release = deferred();
    const locked = deferred();
    const lock = entorno.orm.em.fork().transactional(async (em) => {
      await em.findOneOrFail(Usuario, usuario.id, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      locked.resolve();
      await release.promise;
    });
    const responses = locked.promise.then(() =>
      Promise.all(
        passwords.map((password) => confirm(token, password).timeout(6_000)),
      ),
    );

    try {
      // Ambas confirmaciones deben llegar a la escritura antes de liberar la fila.
      await vi.waitFor(
        async () => {
          const [activity] = await entorno.orm.em
            .getConnection()
            .execute<{ waiting: number }[]>(
              `select count(*)::int as waiting from pg_stat_activity
           where datname = current_database() and wait_event_type = 'Lock'`,
            );
          expect(activity.waiting).toBe(2);
        },
        { timeout: 3_000 },
      );
    } finally {
      release.resolve();
      await Promise.all([lock, responses]);
    }

    const results = await responses;
    expect(results.map(({ status }) => status).sort((a, b) => a - b)).toEqual([
      204, 400,
    ]);
    const winner = results.findIndex(({ status }) => status === 204);
    expectInvalidToken(results[1 - winner]);
    const persisted = await expectRestored(usuario, passwords[winner]);
    await expect(
      hasher.verify(persisted.passwordHash, passwords[1 - winner]),
    ).resolves.toBe(false);
  }, 10_000);

  it('[AUTH-RESET-14] revierte contraseña, consumo y auditoría ante un fallo de escritura', async () => {
    const usuario = await createAccount();
    const token = await issueLink(usuario.email);
    const before = await readAccount(usuario.id);
    const connection = entorno.orm.em.getConnection();
    await connection.execute(`
      create function test_reject_reset() returns trigger language plpgsql as $$
      begin
        raise exception 'Fallo de persistencia de prueba';
      end;
      $$;
    `);
    try {
      // La restricción diferida falla al confirmar la transacción, después del UPDATE.
      await connection.execute(`
        create constraint trigger test_reject_reset after update on usuario
        deferrable initially deferred for each row
        when (old.password_hash is distinct from new.password_hash)
        execute function test_reject_reset();
      `);
      const response = await confirm(token).expect(500);
      expect(response.body).toMatchObject({
        code: 'ERROR_INTERNO',
        message: 'Ocurrió un error inesperado.',
      });
      expect(snapshot(await readAccount(usuario.id))).toEqual(snapshot(before));
    } finally {
      await connection.execute(
        'drop trigger if exists test_reject_reset on usuario',
      );
      await connection.execute('drop function test_reject_reset()');
    }

    await confirm(token).expect(204);
    await expectRestored(usuario, newPassword);
  });

  it('[AUTH-RESET-15] conserva la vigencia anterior y aplica la nueva al emitir otro enlace', async () => {
    const usuario = await createAccount();
    const anterior = await createAccount('otro@gym.example', 'Profesor');
    const tokenAnterior = await issueLink(anterior.email);
    const before = await readAccount(anterior.id);
    expectIssued(before, anterior, tokenAnterior);

    await app?.close();
    app = undefined;
    vi.stubEnv(ttlVariable, '600');
    vi.mocked(Date.now).mockReturnValue(issuedAt + 660_000);
    await startApp();

    const nuevoToken = await issueLink(usuario.email, '10 minutos');
    expectIssued(await readAccount(usuario.id), usuario, nuevoToken, 600);
    expect(snapshot(await readAccount(anterior.id))).toEqual(snapshot(before));
    await confirm(tokenAnterior).expect(204);
    await expectRestored(anterior, newPassword);
  });
});
