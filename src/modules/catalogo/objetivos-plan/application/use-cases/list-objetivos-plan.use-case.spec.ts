import { describe, expect, it, vi } from 'vitest';
import type { ObjetivoPlan } from '../../domain/entities/objetivo-plan.entity.js';
import type { IObjetivosPlanRepository } from '../../domain/interfaces/objetivos-plan.repository.interface.js';
import { ListObjetivosPlanUseCase } from './list-objetivos-plan.use-case.js';

describe('ListObjetivosPlanUseCase', () => {
  it('proyecta la página con identificador, nombre y descripción', async () => {
    const objetivo = {
      id: 3,
      nombre: 'Fuerza',
      descripcion: null,
    } as ObjetivoPlan;
    const repositorio: IObjetivosPlanRepository = {
      findById: vi.fn(),
      findPage: vi.fn().mockResolvedValue({ items: [objetivo], total: 1 }),
    };

    const pagina = await new ListObjetivosPlanUseCase(repositorio).execute({
      page: 1,
      limit: 10,
    });

    expect(pagina).toEqual({
      items: [{ id: 3, nombre: 'Fuerza', descripcion: null }],
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });
});
