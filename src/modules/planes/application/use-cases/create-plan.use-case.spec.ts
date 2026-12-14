import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import type { FindObjetivoPlanByIdUseCase } from '../../../catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';
import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import type { CreatePlanDto } from '../../presentation/dto/create-plan.dto.js';
import { CreatePlanUseCase } from './create-plan.use-case.js';

beforeAll(() => {
  initOrmMetadata();
});

const profesor = { id: 10, nombre: 'Profesor' } as Profesor;

function dto(overrides: Partial<CreatePlanDto> = {}): CreatePlanDto {
  return {
    fechaDesde: '2026-01-05',
    cantidadSemanas: 4,
    alumnoId: 20,
    objetivoId: 30,
    comentario: '  base  ',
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
  };
}

function alumno(overrides: Partial<Alumno> = {}): Alumno {
  return Object.assign(new Alumno(), {
    id: 20,
    nombre: 'Alumno',
    activo: true,
    deletedAt: null,
    profesorAsignado: profesor,
    ...overrides,
  });
}

function ejercicio(id: number, foto: string | null = null): Ejercicio {
  return Object.assign(new Ejercicio(), {
    id,
    nombre: `Ejercicio ${id}`,
    foto,
  });
}

function construir(
  overrides: {
    profesor?: unknown;
    alumno?: unknown;
    objetivo?: unknown;
    ejercicios?: unknown;
    repositorio?: IPlanRepository;
    fotoUrl?: Partial<ResolveFotoUrl>;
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
        overrides.alumno === undefined ? alumno() : overrides.alumno,
      ),
  } as unknown as FindAlumnoByIdIncluyendoBajaUseCase;
  const objetivoUC = {
    execute: vi
      .fn()
      .mockResolvedValue(
        overrides.objetivo === undefined
          ? ({ id: 30, nombre: 'Fuerza' } as ObjetivoPlan)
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
  const repositorio =
    overrides.repositorio ??
    ({
      registrar: vi.fn(async (plan: Plan) => {
        plan.id = 99;
        plan.asignarNumero(1);
        return plan;
      }),
      findVigenteByAlumno: vi.fn(),
      findById: vi.fn(),
      listar: vi.fn(),
      save: vi.fn(),
      actualizar: vi.fn(),
      buscarSeguimiento: vi.fn(),
    } as IPlanRepository);
  const fotoUrl = {
    execute: vi.fn(async (clave: string | null) =>
      clave === null ? null : `url:${clave}`,
    ),
    ...overrides.fotoUrl,
  } as unknown as ResolveFotoUrl;

  return {
    caso: new CreatePlanUseCase(
      profesorUC,
      alumnoUC,
      objetivoUC,
      ejerciciosUC,
      repositorio,
      fotoUrl,
    ),
    repositorio,
  };
}

describe('CreatePlanUseCase', () => {
  it('[PLAN-REG-01] [HU-1] arma el agregado, delega el registro y firma las fotos', async () => {
    const { caso, repositorio } = construir({
      ejercicios: [ejercicio(1, 'mov'), ejercicio(2), ejercicio(3, 'fuerza')],
    });

    const resultado = await caso.execute(dto(), 10);

    expect(repositorio.registrar).toHaveBeenCalledOnce();
    const plan = (repositorio.registrar as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Plan;
    expect(plan.fechaHasta).toBe('2026-02-01');
    expect(plan.comentario).toBe('base');

    expect(resultado).toMatchObject({
      id: 99,
      numeroPlan: 1,
      fechaRegistro: expect.any(String),
      fechaDesde: '2026-01-05',
      fechaHasta: '2026-02-01',
      comentario: 'base',
      alumno: { id: 20, nombre: 'Alumno' },
      profesorId: 10,
      objetivo: { id: 30, nombre: 'Fuerza' },
    });
    expect(resultado.movilidad[0]).toMatchObject({
      ejercicioId: 1,
      foto: 'url:mov',
    });
    expect(resultado.dias[0].ejercicios[0]).toMatchObject({
      ejercicioId: 3,
      foto: 'url:fuerza',
    });
    expect(resultado.prescripcionesSemanales.map((p) => p.nroSemana)).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it('[PLAN-REG-02] [HU-1] [RN-12] rechaza un actor sin perfil de profesor activo', async () => {
    const { caso, repositorio } = construir({ profesor: null });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      constructor: ErrorSemantico,
      codigo: 'PROFESOR_NO_ACTIVO',
      categoria: 'prohibido',
    });
    expect(repositorio.registrar).not.toHaveBeenCalled();
  });

  it('[PLAN-REG-03] [HU-1] responde 404 cuando el alumno no existe', async () => {
    const { caso } = construir({ alumno: null });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ENCONTRADO',
      categoria: 'no_encontrado',
    });
  });

  it('[PLAN-REG-04] [HU-1] [RN-10] responde 409 cuando el alumno está dado de baja', async () => {
    const { caso } = construir({
      alumno: alumno({ activo: false, deletedAt: new Date() }),
    });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ACTIVO',
      categoria: 'conflicto',
    });
  });

  it('[PLAN-REG-04] [HU-1] [RN-10] responde 409 cuando el alumno tiene baja lógica aunque esté activo', async () => {
    const { caso } = construir({
      alumno: alumno({ activo: true, deletedAt: new Date() }),
    });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ACTIVO',
      categoria: 'conflicto',
    });
  });

  it('[PLAN-REG-05] [HU-1] [RN-10] responde 403 cuando el alumno pertenece a otro profesor', async () => {
    const { caso } = construir({
      alumno: alumno({ profesorAsignado: { id: 77 } as Profesor }),
    });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ASIGNADO',
      categoria: 'prohibido',
    });
  });

  it('[PLAN-REG-06] [HU-1] responde 400 cuando el objetivo no está disponible', async () => {
    const { caso } = construir({ objetivo: null });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'OBJETIVO_NO_DISPONIBLE',
      categoria: 'entrada_invalida',
    });
  });

  it('[PLAN-REG-07] [HU-1] responde 400 cuando falta un ejercicio pedido', async () => {
    const { caso } = construir({ ejercicios: [ejercicio(1), ejercicio(2)] });

    await expect(caso.execute(dto(), 10)).rejects.toMatchObject({
      codigo: 'EJERCICIO_NO_DISPONIBLE',
      categoria: 'entrada_invalida',
    });
  });

  it('[PLAN-REG-08] [HU-1] persiste el plan y deja las fotos en null si falla el storage', async () => {
    const { caso, repositorio } = construir({
      fotoUrl: {
        execute: vi.fn().mockRejectedValue(new Error('storage caído')),
      },
    });

    const resultado = await caso.execute(dto(), 10);

    expect(repositorio.registrar).toHaveBeenCalledOnce();
    expect(resultado.movilidad[0].foto).toBeNull();
    expect(resultado.dias[0].ejercicios[0].foto).toBeNull();
  });
});
