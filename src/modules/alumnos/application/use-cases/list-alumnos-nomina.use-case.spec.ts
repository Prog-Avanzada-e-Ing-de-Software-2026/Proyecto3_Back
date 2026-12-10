import { describe, expect, it, vi } from 'vitest';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { ListAlumnosNominaUseCase } from './list-alumnos-nomina.use-case.js';

function crearCasoDeUso(
  listAlumnosNomina: IAlumnoRepository['listAlumnosNomina'],
): ListAlumnosNominaUseCase {
  return new ListAlumnosNominaUseCase({
    existsByNumeroDocumentoIncluyendoBaja: vi.fn(),
    createWithUsuario: vi.fn(),
    updateWithUsuario: vi.fn(),
    findByIdParaBaja: vi.fn(),
    findByIdParaEdicion: vi.fn(),
    findAllAsignadosIncluyendoBaja: vi.fn(),
    deactivateWithUsuario: vi.fn(),
    findByIdParaReactivacion: vi.fn(),
    findByIdParaAsignacion: vi.fn(),
    assignProfesor: vi.fn(),
    reactivateWithUsuario: vi.fn(),
    findById: vi.fn(),
    listarAsignados: vi.fn(),
    findByIdIncluyendoBaja: vi.fn(),
    findActivoByUsuarioId: vi.fn(),
    listAlumnosNomina,
  });
}

describe('ListAlumnosNominaUseCase', () => {
  it('[HU-25] proyecta las filas usando los criterios y el total filtrado', async () => {
    const conProfesor = {
      id: 3,
      nombre: 'Ana García',
      numeroDocumento: '200',
      numeroTelefono: '123',
      fechaNacimiento: '2001-04-12',
      fechaIngreso: '2026-01-01T10:00:00.000Z',
      observaciones: null,
      email: 'ana@gym.test',
      activo: true,
    };
    const sinProfesor = {
      ...conProfesor,
      id: 5,
      numeroDocumento: '201',
      email: 'ag@gym.test',
    };
    const listAlumnosNomina = vi
      .fn<IAlumnoRepository['listAlumnosNomina']>()
      .mockResolvedValue({
        items: [
          { ...conProfesor, profesorId: 8, profesorNombre: 'Martín Pérez' },
          { ...sinProfesor, profesorId: null, profesorNombre: null },
        ],
        total: 7,
      });
    const useCase = crearCasoDeUso(listAlumnosNomina);
    const criterios = {
      page: 2,
      limit: 2,
      nombre: ' garcia ',
      activo: false,
      conProfesor: true,
    };
    const proyectado = (
      data: typeof conProfesor,
      profesorAsignado: { id: number; nombre: string } | null,
    ) => ({
      ...data,
      fechaIngreso: new Date(data.fechaIngreso),
      profesorAsignado,
    });

    await expect(useCase.execute(criterios)).resolves.toEqual({
      items: [
        proyectado(conProfesor, { id: 8, nombre: 'Martín Pérez' }),
        proyectado(sinProfesor, null),
      ],
      page: 2,
      limit: 2,
      totalPages: 4,
    });
    expect(listAlumnosNomina).toHaveBeenCalledExactlyOnceWith(criterios);
  });

  it.each([
    [0, 0],
    [7, 4],
  ])(
    '[HU-25] conserva el total de páginas con una página vacía y %i coincidencias',
    async (total, totalPages) => {
      const listAlumnosNomina = vi
        .fn<IAlumnoRepository['listAlumnosNomina']>()
        .mockResolvedValue({
          items: [],
          total,
        });
      const useCase = crearCasoDeUso(listAlumnosNomina);
      const criterios = { page: 5, limit: 2, conProfesor: false };

      await expect(useCase.execute(criterios)).resolves.toEqual({
        items: [],
        page: 5,
        limit: 2,
        totalPages,
      });
      expect(listAlumnosNomina).toHaveBeenCalledExactlyOnceWith(criterios);
    },
  );
});
