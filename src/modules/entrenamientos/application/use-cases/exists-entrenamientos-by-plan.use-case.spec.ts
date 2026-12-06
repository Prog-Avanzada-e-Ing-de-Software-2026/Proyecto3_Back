import { describe, expect, it, vi } from 'vitest';
import type { IEntrenamientoRepository } from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { ExistsEntrenamientosByPlanUseCase } from './exists-entrenamientos-by-plan.use-case.js';

function construir(existe: boolean) {
  const repo = {
    existsByPlan: vi.fn().mockResolvedValue(existe),
  } as unknown as IEntrenamientoRepository;
  return new ExistsEntrenamientosByPlanUseCase(repo);
}

describe('ExistsEntrenamientosByPlanUseCase', () => {
  it('[RN-15] devuelve verdadero cuando el plan tiene un entrenamiento', async () => {
    const caso = construir(true);

    expect(await caso.execute(5)).toBe(true);
  });

  it('[RN-15] devuelve falso cuando el plan no tiene entrenamientos', async () => {
    const caso = construir(false);

    expect(await caso.execute(5)).toBe(false);
  });
});
