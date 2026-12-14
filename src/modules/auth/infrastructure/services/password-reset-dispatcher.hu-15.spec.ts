import { setImmediate as nextTurn } from 'node:timers/promises';
import { MikroORM } from '@mikro-orm/postgresql';
import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deferred } from '../../../../../test/support/deferred.js';
import { PasswordResetDispatcher } from './password-reset-dispatcher.js';

describe('PasswordResetDispatcher', () => {
  let orm: MikroORM;
  let dispatcher: PasswordResetDispatcher;
  let reloj: number;

  beforeEach(async () => {
    reloj = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => reloj);
    orm = await MikroORM.init({
      dbName: 'dispatcher_hu15_test',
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

  it('[AUTH-RESET-20] admite solo las primeras tres solicitudes por email normalizado hasta que vence la hora', async () => {
    const ejecutadas: number[] = [];
    const programar = (email: string, id: number) =>
      dispatcher.schedule(email, `origen-${id}`, async () => {
        ejecutadas.push(id);
      });

    [
      'alumno@example.test',
      'Alumno@example.test',
      ' alumno@example.test ',
      'ALUMNO@EXAMPLE.TEST',
    ].forEach(programar);
    await nextTurn();
    await nextTurn();
    expect(ejecutadas).toEqual([0, 1, 2]);

    reloj = 60 * 60 * 1000 - 1;
    programar('alumno@example.test', 4);
    await nextTurn();
    expect(ejecutadas).toEqual([0, 1, 2]);

    reloj += 1;
    programar('alumno@example.test', 5);
    await nextTurn();
    expect(ejecutadas).toEqual([0, 1, 2, 5]);
  });

  it('[AUTH-RESET-20] admite solo las primeras veinte solicitudes por origen en quince minutos sin bloquear otros orígenes', async () => {
    const ejecutadas: number[] = [];
    const programar = (origen: string, id: number) =>
      dispatcher.schedule(`alumno-${id}@example.test`, origen, async () => {
        ejecutadas.push(id);
      });

    for (let id = 0; id < 21; id += 1) {
      programar('mismo-origen', id);
      await nextTurn();
    }

    reloj = 15 * 60 * 1000 - 1;
    programar('mismo-origen', 21);
    programar('otro-origen', 22);
    await nextTurn();
    const admitidas = Array.from({ length: 20 }, (_, id) => id);
    expect(ejecutadas).toEqual([...admitidas, 22]);

    reloj += 1;
    programar('mismo-origen', 23);
    await nextTurn();
    expect(ejecutadas).toEqual([...admitidas, 22, 23]);
  });

  it('[AUTH-RESET-21] ejecuta hasta dos tareas, admite 64 pendientes y continúa tras un fallo con un aviso genérico', async () => {
    const primera = deferred();
    const segunda = deferred();
    const pendientes = deferred();
    const aviso = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const iniciadas: number[] = [];
    const completadas: number[] = [];
    let activas = 0;
    let maximoSimultaneas = 0;

    function programar(id: number, habilitada: Promise<void>) {
      dispatcher.schedule(
        `alumno-${id}@example.test`,
        `origen-${id}`,
        async () => {
          iniciadas.push(id);
          activas += 1;
          maximoSimultaneas = Math.max(activas, maximoSimultaneas);
          try {
            await habilitada;
            completadas.push(id);
          } finally {
            activas -= 1;
          }
        },
      );
    }

    programar(0, primera.promise);
    programar(1, segunda.promise);

    try {
      await nextTurn();
      expect(iniciadas).toEqual([0, 1]);
      expect(activas).toBe(2);

      for (let id = 2; id < 67; id += 1) programar(id, pendientes.promise);
      await nextTurn();
      expect(iniciadas).toEqual([0, 1]);
      expect(activas).toBe(2);

      primera.reject(
        new Error(
          'alumno@example.test https://example.test/reset?token=fixture',
        ),
      );
      await nextTurn();
      await nextTurn();

      expect(aviso.mock.calls).toEqual([
        ['Password reset background task failed'],
      ]);
      expect(iniciadas).toEqual([0, 1, 2]);
      expect(activas).toBe(2);
      expect(completadas).toEqual([]);
    } finally {
      primera.resolve();
      segunda.resolve();
      pendientes.resolve();
    }

    // Se programó una tarea de más; los turnos permiten detectar si también se ejecuta.
    for (let turno = 0; turno < 34; turno += 1) await nextTurn();

    const admitidas = Array.from({ length: 66 }, (_, id) => id);
    expect(iniciadas).toEqual(admitidas);
    expect(completadas).toEqual(admitidas.slice(1));
    expect(activas).toBe(0);
    expect(maximoSimultaneas).toBe(2);
    expect(aviso).toHaveBeenCalledOnce();
  });
});
