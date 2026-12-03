import { describe, expect, it, vi } from 'vitest';
import type { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanesListadosReader } from './list-planes.query.interface.js';
import { ListPlanesUseCase } from './list-planes.use-case.js';

function plan(): Plan {
  return {
    id: 5,
    numeroPlan: 2,
    alumno: { id: 20, nombre: 'Alumno Uno' },
    objetivo: { id: 30, nombre: 'Fuerza' },
    fechaDesde: '2026-01-05',
    fechaHasta: '2026-02-01',
    prescripcionesSemanales: { getItems: () => [1, 2, 3, 4] },
    diasPlan: { getItems: () => [1, 2, 3] },
  } as unknown as Plan;
}

function construir(actor: ActorConPerfil, items: Plan[], total: number) {
  const resolve = vi.fn().mockResolvedValue(actor);
  const listar = vi.fn().mockResolvedValue({ items, total });
  const resolveActor = { resolve } as unknown as ResolveActorPerfilHelper;
  const reader: IPlanesListadosReader = { listar };
  return {
    caso: new ListPlanesUseCase(resolveActor, reader),
    listar,
    resolve,
  };
}

describe('ListPlanesUseCase', () => {
  it('proyecta la página con las semanas y los días de cada plan', async () => {
    const { caso, listar, resolve } = construir(
      { tipo: 'profesor', id: 10 },
      [plan()],
      1,
    );

    const pagina = await caso.execute({ page: 1, limit: 10 }, 99);

    expect(resolve).toHaveBeenCalledWith(99);
    expect(listar).toHaveBeenCalledWith({
      actor: { tipo: 'profesor', id: 10 },
      page: 1,
      limit: 10,
    });
    expect(pagina).toEqual({
      items: [
        {
          id: 5,
          numeroPlan: 2,
          objetivo: { id: 30, nombre: 'Fuerza' },
          alumno: { id: 20, nombre: 'Alumno Uno' },
          fechaDesde: '2026-01-05',
          fechaHasta: '2026-02-01',
          cantidadSemanas: 4,
          cantidadDias: 3,
        },
      ],
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  it('devuelve una página vacía sin filas', async () => {
    const { caso } = construir({ tipo: 'alumno', id: 20 }, [], 0);

    await expect(caso.execute({ page: 1, limit: 10 }, 99)).resolves.toEqual({
      items: [],
      page: 1,
      limit: 10,
      totalPages: 0,
    });
  });
});
