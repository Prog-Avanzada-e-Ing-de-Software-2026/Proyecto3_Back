import { describe, expect, it, vi } from 'vitest';
import type { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import { FindEjerciciosByIdsUseCase } from './find-ejercicios-by-ids.use-case.js';

describe('FindEjerciciosByIdsUseCase', () => {
  it('delega la resolución del conjunto en el puerto de ejercicios', async () => {
    const ejercicio = { id: 4 } as Ejercicio;
    const findByIds = vi.fn().mockResolvedValue([ejercicio]);
    const repositorio: IEjerciciosRepository = {
      findById: vi.fn(),
      findPage: vi.fn(),
      findByIds,
    };

    const resultado = await new FindEjerciciosByIdsUseCase(repositorio).execute([
      4,
    ]);

    expect(findByIds).toHaveBeenCalledWith([4]);
    expect(resultado).toEqual([ejercicio]);
  });
});
