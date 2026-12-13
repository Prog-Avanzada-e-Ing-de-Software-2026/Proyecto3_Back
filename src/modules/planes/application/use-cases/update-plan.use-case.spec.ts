import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { ObjectStorageError } from '../../../../common/application/storage/object-storage.error.js';
import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { FindObjetivoPlanByIdUseCase } from '../../../catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';
import { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { PlanFactory } from '../../domain/factories/plan.factory.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import type { UpdatePlanDto } from '../../presentation/dto/update-plan.dto.js';
import { UpdatePlanUseCase } from './update-plan.use-case.js';

beforeAll(() => {
  initOrmMetadata();
});

const profesor = { id: 10 } as Profesor;

function alumnoAsignado(profesorAsignado: unknown = profesor): Alumno {
  return Object.assign(new Alumno(), { id: 20, profesorAsignado });
}

function ejercicio(id: number): Ejercicio {
  return Object.assign(new Ejercicio(), {
    id,
    nombre: `Ejercicio ${id}`,
    foto: `ejercicio-${id}.png`,
  });
}

function plan(fechaDesde = '2026-12-01'): Plan {
  const creado = PlanFactory.crear({
    alumno: alumnoAsignado(),
    profesor,
    objetivo: Object.assign(new ObjetivoPlan(), { id: 30, nombre: 'Fuerza' }),
    fechaDesde,
    cantidadSemanas: 4,
    comentario: null,
    movilidad: [ejercicio(1)],
    core: [ejercicio(2)],
    dias: [{ fuerza: [ejercicio(3)] }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    actorId: 10,
    ahora: new Date('2026-11-01T10:00:00Z'),
  });
  creado.id = 5;
  creado.asignarNumero(3);
  return creado;
}

function dto(overrides: Partial<UpdatePlanDto> = {}): UpdatePlanDto {
  return {
    fechaDesde: '2026-12-01',
    cantidadSemanas: 4,
    objetivoId: 30,
    comentario: null,
    movilidad: [1],
    core: [2],
    dias: [{ fuerza: [3] }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    ...overrides,
  } as UpdatePlanDto;
}

function construir(
  overrides: {
    profesor?: unknown;
    alumno?: unknown;
    plan?: unknown;
    objetivo?: unknown;
    ejercicios?: unknown;
    fotoUrl?: unknown;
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
        overrides.alumno === undefined ? alumnoAsignado() : overrides.alumno,
      ),
  } as unknown as FindAlumnoByIdIncluyendoBajaUseCase;
  const objetivoUC = {
    execute: vi
      .fn()
      .mockResolvedValue(
        overrides.objetivo === undefined
          ? Object.assign(new ObjetivoPlan(), { id: 30, nombre: 'Fuerza' })
          : overrides.objetivo,
      ),
  } as unknown as FindObjetivoPlanByIdUseCase;
  const ejerciciosUC = {
    execute: vi
      .fn()
      .mockResolvedValue(
        overrides.ejercicios === undefined
          ? [ejercicio(1), ejercicio(2), ejercicio(3)]
          : overrides.ejercicios,
      ),
  } as unknown as FindEjerciciosByIdsUseCase;
  const actualizar = vi.fn(async (_plan: Plan) => _plan);
  const repo = {
    findById: vi
      .fn()
      .mockResolvedValue(
        overrides.plan === undefined ? plan() : overrides.plan,
      ),
    actualizar,
  } as unknown as IPlanRepository;
  const fotoUrl = (overrides.fotoUrl ?? {
    execute: vi.fn().mockResolvedValue(null),
  }) as ResolveFotoUrl;
  const useCase = new UpdatePlanUseCase(
    profesorUC,
    alumnoUC,
    objetivoUC,
    ejerciciosUC,
    repo,
    fotoUrl,
  );

  return { useCase, actualizar };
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

describe('UpdatePlanUseCase', () => {
  it('modifica el plan del alumno asignado y devuelve el detalle', async () => {
    const { useCase, actualizar } = construir();

    const resultado = await useCase.execute(5, dto(), 99);

    expect(actualizar).toHaveBeenCalledOnce();
    expect(resultado.id).toBe(5);
    expect(resultado.numeroPlan).toBe(3);
    expect(resultado.situacion).toBe('vigente');
  });

  it('[RN-14] rechaza modificar un plan finalizado', async () => {
    const { useCase, actualizar } = construir({
      plan: plan('2026-10-05'),
    });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe('PLAN_FINALIZADO');
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('[RN-12] rechaza a un profesor no asignado', async () => {
    const { useCase, actualizar } = construir({
      alumno: alumnoAsignado({ id: 11 }),
    });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'ALUMNO_NO_ASIGNADO',
    );
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('[RN-12][RN-14] deniega a un profesor ajeno antes de revelar que el plan está finalizado', async () => {
    const { useCase, actualizar } = construir({
      alumno: alumnoAsignado({ id: 11 }),
      plan: plan('2026-10-05'),
    });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'ALUMNO_NO_ASIGNADO',
    );
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('tolera el fallo de las fotos y confirma la modificación', async () => {
    const fotoUrl = {
      execute: vi
        .fn()
        .mockRejectedValue(
          new ObjectStorageError('getReadUrl', new Error('storage caído')),
        ),
    };
    const { useCase, actualizar } = construir({ fotoUrl });

    const resultado = await useCase.execute(5, dto(), 99);

    expect(actualizar).toHaveBeenCalledOnce();
    expect(resultado.id).toBe(5);
  });

  it('conserva las URLs resueltas cuando falla otra foto en almacenamiento', async () => {
    const fotoUrl = {
      execute: vi.fn(async (clave: string | null) => {
        if (clave === 'ejercicio-2.png') {
          throw new ObjectStorageError('getReadUrl', new Error('S3 caído'));
        }
        return `url:${clave}`;
      }),
    };
    const { useCase, actualizar } = construir({ fotoUrl });

    const resultado = await useCase.execute(5, dto(), 99);

    expect(actualizar).toHaveBeenCalledOnce();
    expect(resultado.movilidad[0].foto).toBe('url:ejercicio-1.png');
    expect(resultado.core[0].foto).toBeNull();
    expect(resultado.dias[0].ejercicios[0].foto).toBe('url:ejercicio-3.png');
  });

  it('propaga un error inesperado al resolver las fotos', async () => {
    const error = new Error('fallo inesperado');
    const fotoUrl = { execute: vi.fn().mockRejectedValue(error) };
    const { useCase, actualizar } = construir({ fotoUrl });

    await expect(useCase.execute(5, dto(), 99)).rejects.toBe(error);
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('rechaza un plan inexistente', async () => {
    const { useCase } = construir({ plan: null });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'PLAN_NO_ENCONTRADO',
    );
  });

  it('rechaza a un usuario sin perfil de profesor activo', async () => {
    const { useCase } = construir({ profesor: null });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'PROFESOR_NO_ACTIVO',
    );
  });

  it('rechaza un objetivo no disponible', async () => {
    const { useCase } = construir({ objetivo: null });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'OBJETIVO_NO_DISPONIBLE',
    );
  });

  it('rechaza un ejercicio no disponible', async () => {
    const { useCase } = construir({ ejercicios: [ejercicio(1)] });

    expect(await codigo(useCase.execute(5, dto(), 99))).toBe(
      'EJERCICIO_NO_DISPONIBLE',
    );
  });
});
