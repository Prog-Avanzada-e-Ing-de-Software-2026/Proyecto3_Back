import { describe, expect, it, vi } from 'vitest';
import type { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ListPlanesUseCase } from './list-planes.use-case.js';

function plan(): Plan {
  return {
    id: 5,
    numeroPlan: 2,
    alumno: { id: 20, nombre: 'Alumno Uno' },
    profesor: { id: 10, nombre: 'Profesor' },
    objetivo: { id: 30, nombre: 'Fuerza' },
    fechaDesde: '2020-01-05',
    fechaHasta: '2020-02-01',
    prescripcionesSemanales: { getItems: () => [1, 2, 3, 4] },
    diasPlan: { getItems: () => [1, 2, 3] },
    situacion: () => 'finalizado' as const,
  } as unknown as Plan;
}

function alumno(profesorId = 10, activo = true): Alumno {
  return Object.assign(new Alumno(), {
    id: 20,
    nombre: 'Alumno Uno',
    activo,
    deletedAt: activo ? null : new Date(),
    profesorAsignado: { id: profesorId },
  });
}

function construir(
  actor: ActorConPerfil,
  items: Plan[],
  total: number,
  alumnoEncontrado: Alumno | null = null,
) {
  const resolve = vi.fn().mockResolvedValue(actor);
  const listar = vi.fn().mockResolvedValue({
    items,
    total,
    cantidades: new Map(
      items.map((item) => [item.id, { semanas: 4, dias: 3 }]),
    ),
  });
  const findAlumnoExecute = vi.fn().mockResolvedValue(alumnoEncontrado);
  const findAlumno = {
    execute: findAlumnoExecute,
  } as unknown as FindAlumnoByIdIncluyendoBajaUseCase;
  const resolveActor = { resolve } as unknown as ResolveActorPerfilHelper;
  const reader = { listar } as unknown as IPlanRepository;
  return {
    caso: new ListPlanesUseCase(
      resolveActor,
      findAlumno,
      new ConsultaPlanesValidator(),
      reader,
    ),
    listar,
    resolve,
    findAlumnoExecute,
  };
}

describe('ListPlanesUseCase', () => {
  it('[PLAN-HIST-08] [HU-4] proyecta la página con el autor, la situación, las semanas y los días', async () => {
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
      alumnoId: undefined,
    });
    expect(pagina).toEqual({
      items: [
        {
          id: 5,
          numeroPlan: 2,
          objetivo: { id: 30, nombre: 'Fuerza' },
          alumno: { id: 20, nombre: 'Alumno Uno' },
          profesor: { id: 10, nombre: 'Profesor' },
          fechaDesde: '2020-01-05',
          fechaHasta: '2020-02-01',
          cantidadSemanas: 4,
          cantidadDias: 3,
          situacion: 'finalizado',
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

  it('[PLAN-HIST-01] [HU-4] filtra el historial del alumno cuando se indica', async () => {
    const { caso, listar, findAlumnoExecute } = construir(
      { tipo: 'profesor', id: 10 },
      [plan()],
      1,
      alumno(),
    );

    await caso.execute({ page: 1, limit: 10, alumnoId: 20 }, 99);

    expect(findAlumnoExecute).toHaveBeenCalledWith(20);
    expect(listar).toHaveBeenCalledWith(
      expect.objectContaining({ alumnoId: 20 }),
    );
  });

  it('[PLAN-HIST-04] [HU-4] rechaza el historial de un alumno no asignado', async () => {
    const { caso, listar } = construir(
      { tipo: 'profesor', id: 10 },
      [],
      0,
      alumno(11),
    );

    await expect(
      caso.execute({ page: 1, limit: 10, alumnoId: 20 }, 99),
    ).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ASIGNADO',
      categoria: 'prohibido',
    });
    expect(listar).not.toHaveBeenCalled();
  });

  it('responde 404 solo cuando el alumno no existe', async () => {
    const inexistente = construir({ tipo: 'profesor', id: 10 }, [], 0, null);
    await expect(
      inexistente.caso.execute({ page: 1, limit: 10, alumnoId: 20 }, 99),
    ).rejects.toMatchObject({ codigo: 'ALUMNO_NO_ENCONTRADO' });

    const inactivo = construir(
      { tipo: 'profesor', id: 10 },
      [],
      0,
      alumno(10, false),
    );
    await expect(
      inactivo.caso.execute({ page: 1, limit: 10, alumnoId: 20 }, 99),
    ).resolves.toMatchObject({ items: [] });
  });
});
