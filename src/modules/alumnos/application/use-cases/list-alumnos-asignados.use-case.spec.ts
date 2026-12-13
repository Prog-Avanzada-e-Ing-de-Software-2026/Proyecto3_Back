import { describe, expect, it, vi } from 'vitest';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { ListAlumnosAsignadosUseCase } from './list-alumnos-asignados.use-case.js';

function alumno(id: number, nombre: string): Alumno {
  return {
    id,
    nombre,
    observaciones: null,
    estaActivo: () => true,
  } as Alumno;
}

function construir(
  profesor: FindProfesorActivoByUsuarioIdUseCase,
  reader: IAlumnoRepository,
) {
  return new ListAlumnosAsignadosUseCase(profesor, reader);
}

describe('ListAlumnosAsignadosUseCase', () => {
  it('[ALUM-CONSULTA-01] [HU-22] resuelve el profesor autenticado y lista solo sus alumnos', async () => {
    const page = toPage([alumno(2, 'Sofía Pérez')], 1, { page: 1, limit: 10 });
    const executeProfesor = vi.fn().mockResolvedValue({ id: 7 });
    const profesor = {
      execute: executeProfesor,
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const listar = vi.fn().mockResolvedValue(page);
    const reader = { listarAsignados: listar } as unknown as IAlumnoRepository;

    const resultado = await construir(profesor, reader).execute(
      { page: 1, limit: 10, nombre: 'so' },
      99,
    );

    expect(executeProfesor).toHaveBeenCalledWith(99);
    expect(listar).toHaveBeenCalledWith({
      profesorId: 7,
      nombre: 'so',
      incluirInactivos: false,
      page: 1,
      limit: 10,
    });
    expect(resultado).toEqual({
      items: [
        { id: 2, nombre: 'Sofía Pérez', observaciones: null, activo: true },
      ],
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  it('[ALUM-CONSULTA-01] [HU-22] [RN-10] rechaza a un actor sin perfil de profesor activo', async () => {
    const profesor = {
      execute: vi.fn().mockResolvedValue(null),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const listar = vi.fn();
    const reader = { listarAsignados: listar } as unknown as IAlumnoRepository;

    await expect(
      construir(profesor, reader).execute({ page: 1, limit: 10 }, 99),
    ).rejects.toMatchObject({
      constructor: ErrorSemantico,
      codigo: 'PROFESOR_NO_ACTIVO',
      categoria: 'prohibido',
    });
    expect(listar).not.toHaveBeenCalled();
  });

  it('[ALUM-CONSULTA-02] [HU-22] propaga al puerto la inclusión de inactivos', async () => {
    const page = toPage([alumno(3, 'Sofía Baja')], 1, {
      page: 1,
      limit: 10,
    });
    const profesor = {
      execute: vi.fn().mockResolvedValue({ id: 7 }),
    } as unknown as FindProfesorActivoByUsuarioIdUseCase;
    const listar = vi.fn().mockResolvedValue(page);
    const reader = { listarAsignados: listar } as unknown as IAlumnoRepository;

    await construir(profesor, reader).execute(
      { page: 1, limit: 10, incluirInactivos: 'true' },
      99,
    );

    expect(listar).toHaveBeenCalledWith({
      profesorId: 7,
      nombre: undefined,
      incluirInactivos: true,
      page: 1,
      limit: 10,
    });
  });
});
