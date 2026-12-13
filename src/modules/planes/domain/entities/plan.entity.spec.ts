import { beforeAll, describe, expect, it } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { PlanFactory } from '../factories/plan.factory.js';
import type {
  ActualizarPlanInput,
  CrearPlanInput,
  CrearPrescripcionSemanal,
} from '../interfaces/plan.input.js';

beforeAll(() => {
  initOrmMetadata();
});

const ahora = new Date('2026-01-01T10:00:00Z');

function ejercicio(id: number): Ejercicio {
  return Object.assign(new Ejercicio(), { id, nombre: `Ejercicio ${id}` });
}

function crear(overrides: Partial<CrearPlanInput> = {}): CrearPlanInput {
  return {
    alumno: Object.assign(new Alumno(), { id: 20 }),
    profesor: Object.assign(new Profesor(), { id: 10 }),
    objetivo: Object.assign(new ObjetivoPlan(), { id: 30, nombre: 'Fuerza' }),
    fechaDesde: '2026-01-05',
    cantidadSemanas: 4,
    comentario: null,
    movilidad: [ejercicio(1)],
    core: [ejercicio(2)],
    dias: [{ fuerza: [ejercicio(3)] }],
    prescripcionesSemanales: [1, 2, 3, 4].map((nroSemana) => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
      nroSemana,
    })),
    actorId: 99,
    ahora,
    ...overrides,
  };
}

function codigo(accion: () => unknown): string {
  try {
    accion();
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorSemantico);
    return (error as ErrorSemantico).codigo;
  }
  throw new Error('La operación debía fallar.');
}

describe('PlanFactory.crear', () => {
  it('[PLAN-REG-01] [HU-1] [RN-04] calcula la fecha de fin inclusiva de una duración válida', () => {
    const plan = PlanFactory.crear(crear());

    expect(plan.fechaDesde).toBe('2026-01-05');
    expect(plan.fechaHasta).toBe('2026-02-01');
    expect(plan.fechaRegistro).toBe(ahora);
    expect(plan.comentario).toBeNull();
  });

  it.each([4, 12])('[PLAN-REG-01] [HU-1] [RN-04] acepta %i semanas', (cantidadSemanas) => {
    const plan = PlanFactory.crear(
      crear({
        cantidadSemanas,
        prescripcionesSemanales: Array.from(
          { length: cantidadSemanas },
          () => ({
            series: 3,
            cantidadObjetivo: 10,
            rir: 2,
            segundosDeDescanso: 90,
          }),
        ),
      }),
    );

    expect(plan.prescripcionesSemanales).toHaveLength(cantidadSemanas);
  });

  it.each([3, 13])('[RN-04] rechaza %i semanas', (cantidadSemanas) => {
    expect(
      codigo(() =>
        PlanFactory.crear(
          crear({
            cantidadSemanas,
            prescripcionesSemanales: Array.from(
              { length: cantidadSemanas },
              () => ({
                series: 3,
                cantidadObjetivo: 10,
                rir: 2,
                segundosDeDescanso: 90,
              }),
            ),
          }),
        ),
      ),
    ).toBe('DURACION_FUERA_DE_RANGO');
  });

  it.each([
    { bloque: 'movilidad', overrides: { movilidad: [] } },
    { bloque: 'core', overrides: { core: [] } },
    { bloque: 'fuerza', overrides: { dias: [{ fuerza: [] }] } },
  ])('[RN-01] rechaza el bloque vacío: $bloque', ({ overrides }) => {
    expect(codigo(() => PlanFactory.crear(crear(overrides)))).toBe(
      'PLAN_BLOQUE_VACIO',
    );
  });

  it.each([0, 6])('[RN-03] rechaza %i días', (cantidad) => {
    const dias = Array.from({ length: cantidad }, (_, indice) => ({
      fuerza: [ejercicio(100 + indice)],
    }));

    expect(codigo(() => PlanFactory.crear(crear({ dias })))).toBe(
      'PLAN_DIAS_FUERA_DE_RANGO',
    );
  });

  it.each([
    {
      caso: 'movilidad y fuerza del mismo día',
      overrides: {
        movilidad: [ejercicio(1)],
        dias: [{ fuerza: [ejercicio(1)] }],
      },
    },
    {
      caso: 'core y fuerza del mismo día',
      overrides: {
        core: [ejercicio(2)],
        dias: [{ fuerza: [ejercicio(2)] }],
      },
    },
    {
      caso: 'movilidad duplicada',
      overrides: { movilidad: [ejercicio(1), ejercicio(1)] },
    },
    {
      caso: 'core duplicado',
      overrides: { core: [ejercicio(2), ejercicio(2)] },
    },
    {
      caso: 'movilidad y core compartidos',
      overrides: {
        movilidad: [ejercicio(1)],
        core: [ejercicio(1)],
      },
    },
    {
      caso: 'fuerza duplicada en el día',
      overrides: { dias: [{ fuerza: [ejercicio(3), ejercicio(3)] }] },
    },
  ])('[PLAN-REG-12] [HU-1] [RN-05] rechaza un ejercicio repetido: $caso', ({ overrides }) => {
    expect(codigo(() => PlanFactory.crear(crear(overrides)))).toBe(
      'EJERCICIO_REPETIDO_EN_DIA',
    );
  });

  it('[PLAN-REG-12] [HU-1] [RN-05] permite el mismo ejercicio en días distintos', () => {
    const plan = PlanFactory.crear(
      crear({
        dias: [{ fuerza: [ejercicio(3)] }, { fuerza: [ejercicio(3)] }],
      }),
    );

    expect(plan.diasPlan).toHaveLength(2);
  });

  it('[RN-02] comparte movilidad y core y conserva el orden de días y bloques', () => {
    const plan = PlanFactory.crear(
      crear({
        movilidad: [ejercicio(4), ejercicio(1)],
        core: [ejercicio(5), ejercicio(2)],
        dias: [
          { fuerza: [ejercicio(7), ejercicio(6)] },
          { fuerza: [ejercicio(8)] },
        ],
        prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
          series: 3,
          cantidadObjetivo: 10,
          rir: 2,
          segundosDeDescanso: 90,
        })),
      }),
    );

    expect(plan.movilidad.getItems().map((item) => item.orden)).toEqual([1, 2]);
    expect(plan.core.getItems().map((item) => item.orden)).toEqual([1, 2]);
    const dias = plan.diasPlan.getItems();
    expect(dias.map((dia) => dia.orden)).toEqual([1, 2]);
    expect(dias[0].ejercicios.getItems().map((item) => item.orden)).toEqual([
      1, 2,
    ]);
    expect(
      dias[0].ejercicios.getItems().map((item) => item.ejercicio.id),
    ).toEqual([7, 6]);
  });

  it('[PLAN-REG-09] [HU-1] [RN-07] exige una prescripción por semana', () => {
    expect(
      codigo(() =>
        PlanFactory.crear(
          crear({
            prescripcionesSemanales: [
              {
                series: 3,
                cantidadObjetivo: 10,
                rir: 2,
                segundosDeDescanso: 90,
              },
              {
                series: 3,
                cantidadObjetivo: 10,
                rir: 2,
                segundosDeDescanso: 90,
              },
              {
                series: 3,
                cantidadObjetivo: 10,
                rir: 2,
                segundosDeDescanso: 90,
              },
            ],
          }),
        ),
      ),
    ).toBe('PRESCRIPCIONES_INCOMPLETAS');
  });

  it.each([
    { campo: 'series', valor: 0 },
    { campo: 'cantidadObjetivo', valor: 0 },
    { campo: 'rir', valor: -1 },
    { campo: 'segundosDeDescanso', valor: -1 },
    { campo: 'series', valor: 1.5 },
  ])(
    '[PLAN-REG-09] [HU-1] [RN-07] rechaza una prescripción con $campo inválido',
    ({ campo, valor }) => {
      const prescripcion = {
        series: 3,
        cantidadObjetivo: 10,
        rir: 2,
        segundosDeDescanso: 90,
        [campo]: valor,
      };

      expect(
        codigo(() =>
          PlanFactory.crear(
            crear({
              prescripcionesSemanales: [
                prescripcion,
                {
                  series: 3,
                  cantidadObjetivo: 10,
                  rir: 2,
                  segundosDeDescanso: 90,
                },
                {
                  series: 3,
                  cantidadObjetivo: 10,
                  rir: 2,
                  segundosDeDescanso: 90,
                },
                {
                  series: 3,
                  cantidadObjetivo: 10,
                  rir: 2,
                  segundosDeDescanso: 90,
                },
              ],
            }),
          ),
        ),
      ).toBe('PRESCRIPCION_INVALIDA');
    },
  );

  it('[PLAN-REG-09] [HU-1] [RN-07] rechaza una prescripción con rir o descanso nulos al crear', () => {
    const base = {
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    };
    for (const campo of ['rir', 'segundosDeDescanso'] as const) {
      const invalida = {
        ...base,
        [campo]: null,
      } as unknown as CrearPrescripcionSemanal;
      expect(
        codigo(() =>
          PlanFactory.crear(
            crear({ prescripcionesSemanales: [invalida, base, base, base] }),
          ),
        ),
      ).toBe('PRESCRIPCION_INVALIDA');
    }
  });

  it('[RN-06] asigna la progresión al plan y numera las semanas por posición', () => {
    const plan = PlanFactory.crear(crear());

    expect(
      plan.prescripcionesSemanales.getItems().map((p) => p.nroSemana),
    ).toEqual([1, 2, 3, 4]);
  });

  it('normaliza el comentario y completa la auditoría de los hijos', () => {
    const plan = PlanFactory.crear(crear({ comentario: '  fuerza base  ' }));

    expect(plan.comentario).toBe('fuerza base');
    expect(plan.createdAt).toBe(ahora);
    expect(plan.createdById).toBe(99);
    expect(plan.updatedAt).toBeNull();
    expect(plan.updatedById).toBeNull();
    expect(plan.deletedAt).toBeNull();
    expect(plan.deletedById).toBeNull();
    expect(plan.movilidad.getItems()[0]).toMatchObject({
      createdAt: ahora,
      createdById: 99,
      updatedAt: null,
      deletedAt: null,
    });
  });
});

describe('Plan.situacion', () => {
  it.each([
    ['2026-01-04', 'futuro'],
    ['2026-01-05', 'vigente'],
    ['2026-01-20', 'vigente'],
    ['2026-02-01', 'vigente'],
    ['2026-02-02', 'finalizado'],
  ])('[PLAN-CONSULTA-06] [HU-3] [RN-08] con hoy %s la situación es %s', (hoy, esperada) => {
    expect(PlanFactory.crear(crear()).situacion(hoy)).toBe(esperada);
  });
});

describe('Plan.abarcaRangoDeFechas', () => {
  // El plan de `crear()` va del 2026-01-05 al 2026-02-01 (4 semanas).
  const plan = () => PlanFactory.crear(crear());

  it('[PLAN-REG-10] [HU-1] [RN-09] detecta el solapamiento con extremos inclusivos', () => {
    const sujeto = plan();

    expect(sujeto.abarcaRangoDeFechas('2026-02-01', '2026-02-10')).toBe(true);
    expect(sujeto.abarcaRangoDeFechas('2025-12-20', '2026-01-05')).toBe(true);
    expect(sujeto.abarcaRangoDeFechas('2026-01-10', '2026-01-20')).toBe(true);
    expect(sujeto.abarcaRangoDeFechas('2025-12-01', '2026-03-01')).toBe(true);
  });

  it('[PLAN-REG-10] [HU-1] [RN-09] no marca solapamiento cuando el rango queda afuera', () => {
    const sujeto = plan();

    expect(sujeto.abarcaRangoDeFechas('2025-12-01', '2026-01-04')).toBe(false);
    expect(sujeto.abarcaRangoDeFechas('2026-02-02', '2026-02-10')).toBe(false);
  });
});

describe('Plan.asegurarPuedeDarseDeBaja', () => {
  it('permite la baja de un plan sin entrenamientos', () => {
    const plan = PlanFactory.crear(crear());

    expect(() => plan.asegurarPuedeDarseDeBaja(false)).not.toThrow();
    expect(plan.deletedAt).toBeNull();
    expect(plan.updatedAt).toBeNull();
  });

  it('[RN-15] rechaza la baja de un plan con entrenamientos', () => {
    const plan = PlanFactory.crear(crear());

    expect(codigo(() => plan.asegurarPuedeDarseDeBaja(true))).toBe(
      'PLAN_CON_ENTRENAMIENTOS',
    );
    expect(plan.deletedAt).toBeNull();
  });

  it('rechaza una segunda baja', () => {
    const plan = PlanFactory.crear(crear());
    plan.deletedAt = new Date('2026-02-10T12:00:00Z');

    expect(codigo(() => plan.asegurarPuedeDarseDeBaja(false))).toBe(
      'PLAN_YA_DADO_DE_BAJA',
    );
  });
});

describe('Plan.actualizar', () => {
  function planConDosDias() {
    const plan = PlanFactory.crear(
      crear({
        cantidadSemanas: 6,
        movilidad: [ejercicio(1), ejercicio(2)],
        core: [ejercicio(3), ejercicio(4)],
        dias: [{ fuerza: [ejercicio(5)] }, { fuerza: [ejercicio(6)] }],
        prescripcionesSemanales: [1, 2, 3, 4, 5, 6].map(() => ({
          series: 3,
          cantidadObjetivo: 10,
          rir: 2,
          segundosDeDescanso: 90,
        })),
      }),
    );
    plan.id = 5;
    plan.asignarNumero(3);
    const [dia1, dia2] = plan.diasPlan.getItems();
    dia1!.id = 101;
    dia2!.id = 102;
    return plan;
  }

  function datosBase(
    overrides: Partial<ActualizarPlanInput> = {},
  ): ActualizarPlanInput {
    return {
      objetivo: Object.assign(new ObjetivoPlan(), {
        id: 30,
        nombre: 'Fuerza',
      }),
      fechaDesde: '2026-02-01',
      cantidadSemanas: 4,
      comentario: null,
      movilidad: [ejercicio(11)],
      core: [ejercicio(12)],
      dias: [{ id: 101, fuerza: [ejercicio(13)] }],
      prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
        series: 3,
        cantidadObjetivo: 10,
        rir: 2,
        segundosDeDescanso: 90,
      })),
      fechaDeNegocio: '2026-01-20',
      actorId: 99,
      instanteDeEdicion: new Date('2026-01-15T10:00:00Z'),
      ...overrides,
    };
  }

  it('recalcula la fecha de fin y conserva identidad, alumno y número', () => {
    const plan = planConDosDias();
    const registro = plan.fechaRegistro;
    const alumno = plan.alumno;

    plan.actualizar(
      datosBase({
        objetivo: Object.assign(new ObjetivoPlan(), {
          id: 31,
          nombre: 'Hipertrofia',
        }),
        fechaDesde: '2026-02-01',
        cantidadSemanas: 6,
        comentario: '  ajuste  ',
        prescripcionesSemanales: [1, 2, 3, 4, 5, 6].map(() => ({
          series: 4,
          cantidadObjetivo: 8,
          rir: 1,
          segundosDeDescanso: 60,
        })),
      }),
    );

    expect(plan.id).toBe(5);
    expect(plan.numeroPlan).toBe(3);
    expect(plan.alumno).toBe(alumno);
    expect(plan.fechaRegistro).toBe(registro);
    expect(plan.fechaDesde).toBe('2026-02-01');
    expect(plan.fechaHasta).toBe('2026-03-14');
    expect(plan.comentario).toBe('ajuste');
    expect(plan.updatedById).toBeNull();
  });

  it('reemplaza los VO y devuelve los hijos que quedaron fuera', () => {
    const plan = planConDosDias();
    const movilidadAnterior = plan.movilidad.getItems()[0]!;
    const prescripcionAnterior = plan.prescripcionesSemanales.getItems()[0]!;

    const removidos = plan.actualizar(datosBase());

    expect(plan.movilidad.getItems()).toHaveLength(1);
    expect(plan.core.getItems()).toHaveLength(1);
    expect(plan.diasPlan.getItems()).toHaveLength(1);
    expect(plan.prescripcionesSemanales.getItems()).toHaveLength(4);
    expect(plan.movilidad.getItems()[0]).not.toBe(movilidadAnterior);
    expect(plan.prescripcionesSemanales.getItems()[0]).not.toBe(
      prescripcionAnterior,
    );
    expect(removidos.dias).toHaveLength(1);
    expect(removidos.prescripcionesSemanales).toHaveLength(6);
    expect(removidos.ejercicios).toHaveLength(6);
  });

  it('conserva la identidad de DiaDelPlan al reordenar', () => {
    const plan = planConDosDias();
    const [dia101, dia102] = plan.diasPlan.getItems();

    const removidos = plan.actualizar(
      datosBase({
        dias: [
          { id: 102, fuerza: [ejercicio(13)] },
          { id: 101, fuerza: [ejercicio(14)] },
        ],
      }),
    );

    const reordenados = plan.diasPlan.getItems();
    expect(reordenados).toHaveLength(2);
    expect(reordenados[0]).toBe(dia102);
    expect(reordenados[0]!.orden).toBe(1);
    expect(reordenados[1]).toBe(dia101);
    expect(reordenados[1]!.orden).toBe(2);
    expect(removidos.dias).toHaveLength(0);
  });

  it('[RN-14] rechaza modificar un plan finalizado', () => {
    const plan = planConDosDias();

    expect(
      codigo(() => plan.actualizar(datosBase({ fechaDeNegocio: '2026-03-01' }))),
    ).toBe('PLAN_FINALIZADO');
  });

  it('conserva el estado ante una validación fallida', () => {
    const plan = planConDosDias();
    const fechaDesde = plan.fechaDesde;
    const prescripciones = plan.prescripcionesSemanales.getItems();
    const movilidad = plan.movilidad.getItems();

    expect(
      codigo(() =>
        plan.actualizar(
          datosBase({
            prescripcionesSemanales: [1, 2, 3].map(() => ({
              series: 3,
              cantidadObjetivo: 10,
              rir: 2,
              segundosDeDescanso: 90,
            })),
          }),
        ),
      ),
    ).toBe('PRESCRIPCIONES_INCOMPLETAS');

    expect(plan.fechaDesde).toBe(fechaDesde);
    expect(plan.prescripcionesSemanales.getItems()).toEqual(prescripciones);
    expect(plan.movilidad.getItems()).toEqual(movilidad);
  });

  it('rechaza un día con un identificador ajeno al plan', () => {
    const plan = planConDosDias();

    expect(
      codigo(() =>
        plan.actualizar(
          datosBase({ dias: [{ id: 999, fuerza: [ejercicio(13)] }] }),
        ),
      ),
    ).toBe('DIA_NO_PERTENECE_AL_PLAN');
  });

  it.each([
    {
      caso: 'duración',
      overrides: { cantidadSemanas: 3 },
      codigo: 'DURACION_FUERA_DE_RANGO',
    },
    {
      caso: 'bloque vacío',
      overrides: { core: [] },
      codigo: 'PLAN_BLOQUE_VACIO',
    },
    {
      caso: 'ejercicio repetido',
      overrides: { movilidad: [ejercicio(1)], core: [ejercicio(1)] },
      codigo: 'EJERCICIO_REPETIDO_EN_DIA',
    },
  ])('rechaza $caso', ({ overrides, codigo: esperado }) => {
    const plan = planConDosDias();

    expect(codigo(() => plan.actualizar(datosBase(overrides)))).toBe(esperado);
  });
});
