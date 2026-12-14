import { describe, expect, it, vi } from 'vitest';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { FilaAlumnoSeguimiento } from '../../domain/interfaces/alumnos-seguimiento.interface.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ListAlumnosSeguimientoUseCase } from './list-alumnos-seguimiento.use-case.js';

function fila(
  overrides: Partial<FilaAlumnoSeguimiento> = {},
): FilaAlumnoSeguimiento {
  return {
    alumnoId: 1,
    alumnoNombre: 'Alumno',
    fechaFinVigente: null,
    fechaInicioSiguientePlan: null,
    ...overrides,
  };
}

function construir(
  profesor: FindProfesorActivoByUsuarioIdUseCase,
  repo: IPlanRepository,
) {
  return new ListAlumnosSeguimientoUseCase(profesor, repo);
}

describe('ListAlumnosSeguimientoUseCase', () => {
  it('[RN-34] profesor inactivo → PROFESOR_NO_ACTIVO', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue(null),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const buscarSeguimiento = vi.fn();
    const repo = { buscarSeguimiento } as unknown as IPlanRepository;

    await expect(
      construir(profesor, repo).execute({ dias: 7 }, 99),
    ).rejects.toMatchObject({
      constructor: ErrorSemantico,
      codigo: 'PROFESOR_NO_ACTIVO',
      categoria: 'prohibido',
    });
    expect(buscarSeguimiento).not.toHaveBeenCalled();
  });

  it('vacío → { items: [] }', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 10 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const repo = {
      buscarSeguimiento: vi.fn().mockResolvedValue([]),
    } as unknown as IPlanRepository;

    const resultado = await construir(profesor, repo).execute(
      { dias: 7 },
      99,
    );

    expect(resultado).toEqual({ items: [] });
  });

  it('entrega profesorId y hoy al puerto', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 10 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const buscarSeguimiento = vi.fn().mockResolvedValue([]);
    const repo = { buscarSeguimiento } as unknown as IPlanRepository;

    await construir(profesor, repo).execute({ dias: 7 }, 99);

    expect(buscarSeguimiento).toHaveBeenCalledWith(
      10,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('clasifica sin_plan y por_terminar', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 10 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const repo = {
      buscarSeguimiento: vi.fn().mockResolvedValue([
        fila({ alumnoId: 1, alumnoNombre: 'Sin Plan', fechaFinVigente: null }),
        fila({
          alumnoId: 2,
          alumnoNombre: 'Por Terminar',
          fechaFinVigente: '2026-03-10',
        }),
      ]),
    } as unknown as IPlanRepository;

    const resultado = await construir(profesor, repo).execute(
      { dias: 7 },
      99,
    );

    expect(resultado.items).toEqual([
      { alumno: { id: 1, nombre: 'Sin Plan' }, estado: 'sin_plan', fechaFin: null },
      {
        alumno: { id: 2, nombre: 'Por Terminar' },
        estado: 'por_terminar',
        fechaFin: '2026-03-10',
      },
    ]);
  });

  it('[RN-40] excluye plan posterior en la semana próxima', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 10 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const repo = {
      buscarSeguimiento: vi.fn().mockResolvedValue([
        fila({
          alumnoId: 1,
          alumnoNombre: 'Con Plan Posterior',
          fechaFinVigente: '2026-03-08',
          fechaInicioSiguientePlan: '2026-03-10',
        }),
      ]),
    } as unknown as IPlanRepository;

    const resultado = await construir(profesor, repo).execute(
      { dias: 7 },
      99,
    );

    expect(resultado.items).toEqual([]);
  });

  it('excluye vigente fuera de fechaLimite', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 10 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const repo = {
      buscarSeguimiento: vi.fn().mockResolvedValue([
        fila({
          alumnoId: 1,
          alumnoNombre: 'Fuera de Rango',
          fechaFinVigente: '2099-12-31',
        }),
      ]),
    } as unknown as IPlanRepository;

    const resultado = await construir(profesor, repo).execute(
      { dias: 7 },
      99,
    );

    expect(resultado.items).toEqual([]);
  });
});
