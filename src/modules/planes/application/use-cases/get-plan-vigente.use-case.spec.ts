import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import type { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Plan } from '../../domain/entities/plan.entity.js';
import { PlanFactory } from '../../domain/factories/plan.factory.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { GetPlanVigenteUseCase } from './get-plan-vigente.use-case.js';

beforeAll(() => {
  initOrmMetadata();
});

const hoy = new Date();

function ejercicio(id: number, foto: string | null = null): Ejercicio {
  return Object.assign(new Ejercicio(), {
    id,
    nombre: `Ejercicio ${id}`,
    foto,
  });
}

function alumno(overrides: Partial<Alumno> = {}): Alumno {
  return Object.assign(new Alumno(), {
    id: 20,
    nombre: 'Alumno',
    activo: true,
    deletedAt: null,
    profesorAsignado: { id: 10 },
    ...overrides,
  });
}

function plan(): Plan {
  const planCreado = PlanFactory.crear({
    alumno: alumno(),
    profesor: { id: 10, nombre: 'Profesor' } as Profesor,
    objetivo: { id: 30, nombre: 'Fuerza' } as ObjetivoPlan,
    fechaDesde: '2026-01-05',
    cantidadSemanas: 4,
    comentario: null,
    movilidad: [ejercicio(1, 'mov')],
    core: [ejercicio(2)],
    dias: [{ fuerza: [ejercicio(3, 'fuerza')] }, { fuerza: [ejercicio(4)] }],
    prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
      series: 3,
      cantidadObjetivo: 10,
      rir: 2,
      segundosDeDescanso: 90,
    })),
    actorId: 10,
    ahora: hoy,
  });
  planCreado.id = 5;
  planCreado.asignarNumero(3);
  return planCreado;
}

function construir(overrides: {
  actor?: unknown;
  alumno?: unknown;
  plan?: unknown;
} = {}) {
  const resolveActor = {
    resolve: vi.fn().mockResolvedValue(
      overrides.actor === undefined
        ? { tipo: 'alumno', id: 20 }
        : overrides.actor,
    ),
  } as unknown as ResolveActorPerfilHelper;
  const findAlumno = {
    execute: vi.fn().mockResolvedValue(
      overrides.alumno === undefined ? alumno() : overrides.alumno,
    ),
  } as unknown as FindAlumnoByIdIncluyendoBajaUseCase;
  const planes = {
    registrar: vi.fn(),
    findVigenteByAlumno: vi.fn().mockResolvedValue(
      overrides.plan === undefined ? plan() : overrides.plan,
    ),
    findById: vi.fn(),
    listar: vi.fn(),
    save: vi.fn(),
    actualizar: vi.fn(),
    buscarSeguimiento: vi.fn(),
  } as IPlanRepository;
  const fotoUrl = {
    execute: vi.fn(async (clave: string | null) =>
      clave === null ? null : `url:${clave}`,
    ),
  } as unknown as ResolveFotoUrl;
  const caso = new GetPlanVigenteUseCase(
    resolveActor,
    findAlumno,
    new ConsultaPlanesValidator(),
    planes,
    fotoUrl,
  );

  return { caso, planes };
}

describe('GetPlanVigenteUseCase', () => {
  it('[PLAN-CONSULTA-01] [HU-3] devuelve el plan vigente con orden y fotos firmadas', async () => {
    const { caso, planes } = construir();

    const resultado = await caso.execute(20, 99);

    expect(planes.findVigenteByAlumno).toHaveBeenCalledWith(
      20,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
    expect(resultado).toMatchObject({
      id: 5,
      numeroPlan: 3,
      alumno: { id: 20, nombre: 'Alumno' },
      profesorId: 10,
      objetivo: { id: 30, nombre: 'Fuerza' },
      fechaDesde: '2026-01-05',
      fechaHasta: '2026-02-01',
      fechaRegistro: hoy.toISOString(),
      comentario: null,
    });
    expect(resultado.movilidad[0]).toMatchObject({
      ejercicioId: 1,
      foto: 'url:mov',
    });
    expect(resultado.dias.map((dia) => dia.orden)).toEqual([1, 2]);
    expect(resultado.dias[0].ejercicios[0]).toMatchObject({
      ejercicioId: 3,
      foto: 'url:fuerza',
    });
    expect(resultado.dias[1].ejercicios[0].foto).toBeNull();
    expect(resultado.prescripcionesSemanales.map((p) => p.nroSemana)).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it('[PLAN-CONSULTA-05] [HU-3] propaga el 403 cuando el actor no tiene perfil activo', async () => {
    const { caso } = construir({
      actor: Promise.reject(
        new ErrorSemantico(
          'prohibido',
          'ALUMNO_ACTIVO_REQUERIDO',
          'La consulta requiere un perfil activo.',
        ),
      ),
    });

    await expect(caso.execute(20, 99)).rejects.toMatchObject({
      codigo: 'ALUMNO_ACTIVO_REQUERIDO',
      categoria: 'prohibido',
    });
  });

  it('responde 404 cuando el alumno no existe', async () => {
    const { caso } = construir({ alumno: null });

    await expect(caso.execute(20, 99)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ENCONTRADO',
      categoria: 'no_encontrado',
    });
  });

  it('[PLAN-CONSULTA-04] [HU-3] permite al profesor consultar el plan de un alumno dado de baja', async () => {
    const { caso } = construir({
      actor: { tipo: 'profesor', id: 10 },
      alumno: alumno({ activo: false, deletedAt: new Date() }),
    });

    await expect(caso.execute(20, 99)).resolves.toMatchObject({ id: 5 });
  });

  it('[PLAN-CONSULTA-05] [HU-3] rechaza al alumno que consulta el plan de otro', async () => {
    const { caso } = construir({
      alumno: alumno({ id: 21, profesorAsignado: { id: 10 } as Profesor }),
    });

    await expect(caso.execute(21, 99)).rejects.toMatchObject({
      codigo: 'ALUMNO_AJENO',
      categoria: 'prohibido',
    });
  });

  it('[PLAN-CONSULTA-03] [HU-3] responde 404 cuando no hay plan vigente', async () => {
    const { caso } = construir({ plan: null });

    await expect(caso.execute(20, 99)).rejects.toMatchObject({
      codigo: 'PLAN_VIGENTE_NO_ENCONTRADO',
      categoria: 'no_encontrado',
    });
  });
});
