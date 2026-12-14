import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { Plan } from '../../../planes/domain/entities/plan.entity.js';
import type { EntrenamientoInput } from '../interfaces/entrenamiento.input.js';
import { EntrenamientoFactory } from './entrenamiento.factory.js';

beforeAll(() => {
  initOrmMetadata();
});

const fechaRegistro = new Date('2026-12-06T21:15:00.000Z');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(fechaRegistro);
});
afterEach(() => vi.useRealTimers());

function crearEntrada(): EntrenamientoInput {
  const alumno = Object.assign(new Alumno(), { id: 7, activo: true });
  const plan = Object.assign(new Plan(), {
    alumno,
    fechaDesde: '2026-12-01',
    fechaHasta: '2026-12-28',
  });
  return {
    alumno,
    plan,
    ejercicios: [
      {
        ejercicio: Object.assign(new Ejercicio(), { id: 42 }),
        series: [{ cantidad: 10 }],
      },
    ],
    comentario: 'Última serie',
  };
}

describe('EntrenamientoFactory', () => {
  it('[ENTR-REG-08] [RN-16] [RN-18] finaliza con la fecha asignada y un ejercicio ajeno al plan vigente', () => {
    const input = crearEntrada();

    const entrenamiento = new EntrenamientoFactory().crear(input);

    expect(entrenamiento).toMatchObject({
      alumno: input.alumno,
      plan: input.plan,
      fecha: fechaRegistro,
      comentario: input.comentario,
    });
    const [realizado] = entrenamiento.ejerciciosRealizados.getItems();
    expect(realizado.ejercicio.id).toBe(42);
    expect(realizado.series.getItems()).toEqual([
      expect.objectContaining({ cantidad: 10, peso: null }),
    ]);
  });

  it('[ENTR-REG-07] [RN-17] rechaza un plan ausente, ajeno o fuera de vigencia', () => {
    const input = crearEntrada();
    const otroAlumno = Object.assign(new Alumno(), { id: 8 });
    const variantes = [
      { ...input, plan: null },
      {
        ...input,
        plan: Object.assign(new Plan(), input.plan, { alumno: otroAlumno }),
      },
      {
        ...input,
        plan: Object.assign(new Plan(), input.plan, {
          fechaHasta: '2026-12-05',
        }),
      },
    ];

    for (const datos of variantes) {
      expect(() => new EntrenamientoFactory().crear(datos)).toThrow(
        expect.objectContaining({ codigo: 'PLAN_VIGENTE_NO_ENCONTRADO' }),
      );
    }
  });

  it('[ENTR-REG-02] [RN-34] rechaza el registro para un alumno dado de baja', () => {
    const input = crearEntrada();
    input.alumno.darDeBaja();

    expect(() => new EntrenamientoFactory().crear(input)).toThrow(
      expect.objectContaining({ codigo: 'ALUMNO_ACTIVO_REQUERIDO' }),
    );
  });

  it('[ENTR-REG-10B] [RN-21] reconoce un ejercicio repetido por su identificador', () => {
    const input = crearEntrada();
    const repetido = {
      ejercicio: Object.assign(new Ejercicio(), { id: 42 }),
      series: [{ cantidad: 3 }],
    };

    expect(() =>
      new EntrenamientoFactory().crear({
        ...input,
        ejercicios: [...input.ejercicios, repetido],
      }),
    ).toThrow(expect.objectContaining({ codigo: 'EJERCICIO_REPETIDO' }));
  });

  it('[ENTR-REG-18] [RN-23] rechaza un entrenamiento vacío y un ejercicio sin series', () => {
    const input = crearEntrada();
    const [ejercicio] = input.ejercicios;

    expect(() =>
      new EntrenamientoFactory().crear({ ...input, ejercicios: [] }),
    ).toThrow(
      expect.objectContaining({ codigo: 'ENTRENAMIENTO_SIN_EJERCICIOS' }),
    );
    expect(() =>
      new EntrenamientoFactory().crear({
        ...input,
        ejercicios: [
          ejercicio,
          { ejercicio: Object.assign(new Ejercicio(), { id: 43 }), series: [] },
        ],
      }),
    ).toThrow(expect.objectContaining({ codigo: 'EJERCICIO_SIN_SERIES' }));
  });
});
