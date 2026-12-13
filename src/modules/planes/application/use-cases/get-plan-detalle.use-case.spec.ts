import { describe, expect, it, vi } from 'vitest';
import type { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { GetPlanDetalleUseCase } from './get-plan-detalle.use-case.js';

function plan(overrides: Record<string, unknown> = {}): Plan {
  return {
    id: 5,
    numeroPlan: 2,
    fechaDesde: '2026-01-05',
    fechaHasta: '2026-02-01',
    situacion: () => 'vigente',
    fechaRegistro: new Date('2026-01-05T10:00:00Z'),
    comentario: null,
    alumno: {
      id: 20,
      nombre: 'Alumno Uno',
      activo: true,
      deletedAt: null,
      profesorAsignado: { id: 10 },
      estaActivo: () => true,
      estaAsignadoA: (id: number) => id === 10,
      puedeSerConsultadoPor: (actor: ActorConPerfil) =>
        actor.tipo === 'alumno' ? actor.id === 20 : actor.id === 10,
    },
    profesor: { id: 10 },
    objetivo: { id: 30, nombre: 'Fuerza' },
    movilidad: { getItems: () => [] },
    core: { getItems: () => [] },
    diasPlan: { getItems: () => [] },
    prescripcionesSemanales: { getItems: () => [] },
    ...overrides,
  } as unknown as Plan;
}

function construir(actor: ActorConPerfil, detalle: Plan | null) {
  const resolveActor = {
    resolve: vi.fn().mockResolvedValue(actor),
  } as unknown as ResolveActorPerfilHelper;
  const findById = vi.fn().mockResolvedValue(detalle);
  const planes = {
    findById,
    findVigenteByAlumno: vi.fn(),
    registrar: vi.fn(),
    listar: vi.fn(),
    save: vi.fn(),
    actualizar: vi.fn(),
    buscarSeguimiento: vi.fn(),
  } as IPlanRepository;
  const fotoUrl = {
    execute: vi.fn().mockResolvedValue(null),
  } as unknown as ResolveFotoUrl;
  const caso = new GetPlanDetalleUseCase(
    resolveActor,
    new ConsultaPlanesValidator(),
    planes,
    fotoUrl,
  );
  return { caso, findById };
}

describe('GetPlanDetalleUseCase', () => {
  it('[PLAN-HIST-05] [HU-4] devuelve el detalle al alumno titular', async () => {
    const { caso, findById } = construir({ tipo: 'alumno', id: 20 }, plan());

    const resultado = await caso.execute(5, 99);

    expect(findById).toHaveBeenCalledWith(5);
    expect(resultado).toMatchObject({
      id: 5,
      numeroPlan: 2,
      alumno: { id: 20, nombre: 'Alumno Uno' },
      profesorId: 10,
      objetivo: { id: 30, nombre: 'Fuerza' },
    });
  });

  it('[PLAN-HIST-05] [HU-4] devuelve el detalle al profesor asignado', async () => {
    const { caso } = construir({ tipo: 'profesor', id: 10 }, plan());

    await expect(caso.execute(5, 99)).resolves.toMatchObject({ id: 5 });
  });

  it('[PLAN-HIST-05] [HU-4] rechaza al profesor no asignado sin revelar el plan', async () => {
    const { caso } = construir({ tipo: 'profesor', id: 11 }, plan());

    await expect(caso.execute(5, 99)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ASIGNADO',
      categoria: 'prohibido',
    });
  });

  it('[PLAN-HIST-05] [HU-4] responde 404 cuando el plan no existe o está dado de baja', async () => {
    const { caso } = construir({ tipo: 'alumno', id: 20 }, null);

    await expect(caso.execute(5, 99)).rejects.toMatchObject({
      codigo: 'PLAN_NO_ENCONTRADO',
      categoria: 'no_encontrado',
    });
  });

  it('[PLAN-HIST-05] [HU-4] permite al profesor consultar el plan de un alumno inactivo', async () => {
    const { caso } = construir(
      { tipo: 'profesor', id: 10 },
      plan({
        alumno: {
          id: 20,
          nombre: 'Alumno Uno',
          activo: false,
          deletedAt: new Date(),
          profesorAsignado: { id: 10 },
          estaActivo: () => false,
          estaAsignadoA: (id: number) => id === 10,
          puedeSerConsultadoPor: (actor: ActorConPerfil) =>
            actor.tipo === 'alumno' ? actor.id === 20 : actor.id === 10,
        },
      }),
    );

    await expect(caso.execute(5, 99)).resolves.toMatchObject({ id: 5 });
  });
});
