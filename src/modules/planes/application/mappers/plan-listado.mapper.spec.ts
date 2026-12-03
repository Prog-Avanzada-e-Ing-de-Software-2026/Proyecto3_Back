import { describe, expect, it } from 'vitest';
import type { Plan } from '../../domain/entities/plan.entity.js';
import { toPlanListado } from './plan-listado.mapper.js';

function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: 5,
    numeroPlan: 2,
    objetivo: { id: 30, nombre: 'Fuerza' },
    alumno: { id: 20, nombre: 'Alumno Uno' },
    profesor: { id: 10, nombre: 'Profesor' },
    fechaDesde: '2026-01-05',
    fechaHasta: '2026-02-01',
    prescripcionesSemanales: { getItems: () => [1, 2, 3, 4] },
    diasPlan: { getItems: () => [1, 2, 3] },
    ...overrides,
  } as unknown as Plan;
}

describe('toPlanListado', () => {
  it.each([
    ['2026-01-04', 'futuro'],
    ['2026-01-05', 'vigente'],
    ['2026-01-20', 'vigente'],
    ['2026-02-01', 'vigente'],
    ['2026-02-02', 'finalizado'],
  ])('[RN-08] con hoy %s la situación es %s', (hoy, esperado) => {
    expect(toPlanListado(plan(), hoy).situacion).toBe(esperado);
  });

  it('proyecta la fila completa con el autor, las semanas y los días', () => {
    expect(toPlanListado(plan(), '2026-01-20')).toEqual({
      id: 5,
      numeroPlan: 2,
      objetivo: { id: 30, nombre: 'Fuerza' },
      alumno: { id: 20, nombre: 'Alumno Uno' },
      profesor: { id: 10, nombre: 'Profesor' },
      fechaDesde: '2026-01-05',
      fechaHasta: '2026-02-01',
      cantidadSemanas: 4,
      cantidadDias: 3,
      situacion: 'vigente',
    });
  });
});
