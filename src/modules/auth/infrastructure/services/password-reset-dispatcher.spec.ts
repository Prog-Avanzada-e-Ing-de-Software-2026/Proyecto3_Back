import { deferred } from '../../../../../test/support/deferred.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { MikroORM, RequestContext } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MailDeliveryError } from '../../../../common/application/mail/mail-delivery.error.js';
import { PasswordResetDispatcher } from './password-reset-dispatcher.js';

describe('PasswordResetDispatcher', () => {
  let orm: MikroORM;
  let dispatcher: PasswordResetDispatcher;
  let clock = 0;

  beforeEach(async () => {
    clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
    // No database operation: this test exercises real ORM context forks only.
    orm = await MikroORM.init({
      dbName: 'dispatcher_test',
      entities: [],
      discovery: { warnWhenNoEntities: false },
    });
    dispatcher = new PasswordResetDispatcher(orm.em);
  });

  afterEach(async () => {
    await dispatcher.onModuleDestroy();
    await orm.close();
    vi.restoreAllMocks();
  });

  it('[HU 15] admite de forma síncrona y ejecuta cada trabajo fuera del contexto HTTP', async () => {
    const httpContext = new AsyncLocalStorage<boolean>();
    const finished = deferred();
    const jobs =
      vi.fn<
        (
          before: ReturnType<typeof RequestContext.getEntityManager>,
          after: ReturnType<typeof RequestContext.getEntityManager>,
          http: boolean | undefined,
        ) => void
      >();
    const logger = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    const httpEm = httpContext.run(true, () =>
      RequestContext.create(orm.em, () => {
        const email = 'first@example.test';
        const task = async () => {
          const initial = RequestContext.getEntityManager();
          await Promise.resolve();
          jobs(
            initial,
            RequestContext.getEntityManager(),
            httpContext.getStore(),
          );
          if (jobs.mock.calls.length === 2) finished.resolve();
        };

        expect(dispatcher.schedule(email, 'origin', task)).toBeUndefined();
        dispatcher.schedule('second@example.test', 'origin', task);
        expect(jobs).not.toHaveBeenCalled();
        return RequestContext.getEntityManager();
      }),
    );

    await finished.promise;
    const [[first, firstAfter, firstHttp], [second, secondAfter, secondHttp]] =
      jobs.mock.calls;
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first).not.toBe(httpEm);
    expect(second).not.toBe(httpEm);
    expect(first).not.toBe(second);
    expect(firstAfter).toBe(first);
    expect(secondAfter).toBe(second);
    expect(first?.getLoggerContext()).toEqual({ enabled: false });
    expect(second?.getLoggerContext()).toEqual({ enabled: false });
    expect(firstHttp).toBeUndefined();
    expect(secondHttp).toBeUndefined();
    expect(logger).not.toHaveBeenCalled();
  });

  it('[HU 15] limita el email normalizado aunque cambie el origen y vuelve a admitir al vencer', async () => {
    const work = vi.fn(() => Promise.resolve());
    for (const [index, email] of [
      'person@example.test',
      'Person@example.test',
      ' person@example.test ',
      'PERSON@example.test',
    ].entries()) {
      dispatcher.schedule(email, `origin-${index}`, work);
    }

    await nextTurn();
    await nextTurn();
    expect(work).toHaveBeenCalledTimes(3);

    clock += 60 * 60 * 1000;
    dispatcher.schedule('person@example.test', 'new-origin', work);
    await nextTurn();

    expect(work).toHaveBeenCalledTimes(4);
  });

  it('[HU 15] limita el origen aunque cambie el email sin bloquear otros orígenes', async () => {
    const sameOrigin = vi.fn(() => Promise.resolve());
    const otherOrigin = vi.fn(() => Promise.resolve());
    for (let index = 0; index < 21; index += 1) {
      dispatcher.schedule(
        `person-${index}@example.test`,
        'same-origin',
        sameOrigin,
      );
      await nextTurn();
    }
    dispatcher.schedule('other@example.test', 'other-origin', otherOrigin);
    await nextTurn();

    expect(sameOrigin).toHaveBeenCalledTimes(20);
    expect(otherOrigin).toHaveBeenCalledOnce();
  });

  it('[HU 15] acota trabajos concurrentes y pendientes, aunque el envío esté demorado', async () => {
    const firstBatch = deferred();
    const started = vi.fn(() => firstBatch.promise);
    const queued = vi.fn(() => Promise.resolve());
    for (let index = 0; index < 2; index += 1) {
      dispatcher.schedule(
        `active-${index}@example.test`,
        'active-origin',
        started,
      );
    }
    await nextTurn();
    for (let index = 0; index < 65; index += 1) {
      dispatcher.schedule(
        `pending-${index}@example.test`,
        `origin-${index}`,
        queued,
      );
    }

    try {
      await nextTurn();
      expect(started).toHaveBeenCalledTimes(2);
      expect(queued).not.toHaveBeenCalled();
    } finally {
      firstBatch.resolve();
    }

    for (let turn = 0; turn < 34; turn += 1) await nextTurn();
    expect(queued).toHaveBeenCalledTimes(64);
  });

  it('[HU 15] acota las claves de admisión y recupera espacio cuando vencen', async () => {
    const work = vi.fn(() => Promise.resolve());
    for (let index = 0; index < 1025; index += 1) {
      dispatcher.schedule(
        `person-${index}@example.test`,
        `origin-${index}`,
        work,
      );
      await nextTurn();
    }
    expect(work).toHaveBeenCalledTimes(1024);

    clock += 60 * 60 * 1000;
    dispatcher.schedule('new@example.test', 'new-origin', work);
    await nextTurn();

    expect(work).toHaveBeenCalledTimes(1025);
  });

  it('[HU 15] diagnostica un fallo sin copiar la excepción ni detener los siguientes trabajos', async () => {
    const warning = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const failure = vi.fn(() =>
      Promise.reject(
        Object.assign(new Error('private-email link secret'), {
          name: 'MailDeliveryError',
          reason: 'private-reason',
        }),
      ),
    );
    const later = vi.fn(() => Promise.resolve());
    dispatcher.schedule('person@example.test', 'origin', failure);
    dispatcher.schedule('other@example.test', 'origin', later);
    await nextTurn();

    expect(warning.mock.calls).toEqual([
      ['Password reset background task failed'],
    ]);
    expect(failure).toHaveBeenCalledOnce();
    expect(later).toHaveBeenCalledOnce();
  });

  it('[HU 15] registra solo la categoría segura de un fallo SMTP', async () => {
    const warning = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const failure = Object.assign(new MailDeliveryError('authentication'), {
      cause: new Error('fixture SMTP credentials and reset link'),
    });
    dispatcher.schedule('person@example.test', 'origin', () =>
      Promise.reject(failure),
    );
    await nextTurn();

    expect(warning.mock.calls).toEqual([
      [
        {
          message: 'Password reset background task failed',
          mailFailure: 'authentication',
        },
      ],
    ]);
  });

  it('[HU 15] al cerrar descarta lo pendiente y espera lo que ya comenzó', async () => {
    const running = deferred();
    const active = vi.fn(() => running.promise);
    const dropped = vi.fn(() => Promise.resolve());
    dispatcher.schedule('first@example.test', 'origin', active);
    dispatcher.schedule('second@example.test', 'origin', active);
    await nextTurn();
    dispatcher.schedule('queued@example.test', 'origin', dropped);

    const finished = vi.fn();
    const shutdown = dispatcher.onModuleDestroy().then(finished);
    try {
      dispatcher.schedule('late@example.test', 'origin', dropped);
      await nextTurn();
      expect(finished).not.toHaveBeenCalled();
    } finally {
      running.resolve();
      await shutdown;
    }

    expect(active).toHaveBeenCalledTimes(2);
    expect(finished).toHaveBeenCalledOnce();
    expect(dropped).not.toHaveBeenCalled();
  });
});
