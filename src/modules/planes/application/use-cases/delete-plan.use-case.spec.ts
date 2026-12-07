import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { ExistsEntrenamientosByPlanUseCase } from '../../../entrenamientos/application/use-cases/exists-entrenamientos-by-plan.use-case.js';
import type { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { PlanFactory } from '../../domain/factories/plan.factory.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { DeletePlanUseCase } from './delete-plan.use-case.js';

beforeAll(() => {
  initOrmMetadata();
});

const profesor = { id: 10 } as Profesor;

function alumnoAsignado(profesorAsignado: unknown = profesor): Alumno {
  return Object.assign(new Alumno(), { id: 20, profesorAsignado });
}

function plan(): Plan {
  return PlanFactory.crear({
    alumno: alumnoAsignado(),
    profesor,
    objetivo: Object.assign(new ObjetivoPlan(), { id: 30, nombre: 'Fuerza' }),
    fechaDesde: '2026-01-05',
    cantidadSemanas: 4,
    comentario: null,
    movilidad: [Object.assign(new Ejercicio(), { id: 1 })],
    core: [Object.assign(new Ejercicio(), { id: 2 })],
    dias: [{ fuerza: [Object.assign(new Ejercicio(), { id: 3 })] }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    actorId: 10,
    ahora: new Date('2026-01-01T10:00:00Z'),
  });
}

function construir(
  overrides: {
    profesor?: unknown;
    alumno?: unknown;
    existe?: boolean;
    plan?: unknown;
  } = {},
) {
  const profesorUC = {
    execute: vi
      .fn()
      .mockResolvedValue(
        overrides.profesor === undefined ? profesor : overrides.profesor,
      ),
  } as unknown as FindProfesorActivoByUsuarioIdUseCase;
  const alumnoUC = {
    execute: vi
      .fn()
      .mockResolvedValue(
        overrides.alumno === undefined
          ? alumnoAsignado()
          : overrides.alumno,
      ),
  } as unknown as FindAlumnoByIdIncluyendoBajaUseCase;
  const existeUC = {
    execute: vi.fn().mockResolvedValue(overrides.existe ?? false),
  } as unknown as ExistsEntrenamientosByPlanUseCase;
  const eliminar = vi.fn().mockResolvedValue(undefined);
  const repo = {
    findById: vi
      .fn()
      .mockResolvedValue(overrides.plan === undefined ? plan() : overrides.plan),
    eliminar,
  } as unknown as IPlanRepository;
  const useCase = new DeletePlanUseCase(
    profesorUC,
    alumnoUC,
    existeUC,
    repo,
  );

  return { useCase, eliminar };
}

async function codigo(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorSemantico);
    return (error as ErrorSemantico).codigo;
  }
  throw new Error('La operación debía fallar.');
}

describe('DeletePlanUseCase', () => {
  it('[RN-12] da de baja el plan del alumno asignado', async () => {
    const { useCase, eliminar } = construir();

    await useCase.execute(5, 99);

    expect(eliminar).toHaveBeenCalledOnce();
    const [planBorrado] = eliminar.mock.calls[0];
    expect(planBorrado.deletedById).toBe(99);
    expect(planBorrado.deletedAt).toBeInstanceOf(Date);
  });

  it('[RN-15] rechaza la baja de un plan con entrenamientos', async () => {
    const { useCase, eliminar } = construir({ existe: true });

    expect(await codigo(useCase.execute(5, 99))).toBe(
      'PLAN_CON_ENTRENAMIENTOS',
    );
    expect(eliminar).not.toHaveBeenCalled();
  });

  it('[RN-12] rechaza a un profesor no asignado al alumno', async () => {
    const { useCase, eliminar } = construir({
      alumno: alumnoAsignado({ id: 11 }),
    });

    expect(await codigo(useCase.execute(5, 99))).toBe('ALUMNO_NO_ASIGNADO');
    expect(eliminar).not.toHaveBeenCalled();
  });

  it('rechaza un plan inexistente', async () => {
    const { useCase } = construir({ plan: null });

    expect(await codigo(useCase.execute(5, 99))).toBe('PLAN_NO_ENCONTRADO');
  });

  it('rechaza a un usuario sin perfil de profesor activo', async () => {
    const { useCase } = construir({ profesor: null });

    expect(await codigo(useCase.execute(5, 99))).toBe('PROFESOR_NO_ACTIVO');
  });
});
