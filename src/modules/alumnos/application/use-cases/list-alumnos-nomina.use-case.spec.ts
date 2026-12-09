import { describe, expect, it, vi } from 'vitest';
import type { IAlumnoNominaReader } from './alumno-nomina-reader.interface.js';
import { ListAlumnosNominaUseCase } from './list-alumnos-nomina.use-case.js';

describe('ListAlumnosNominaUseCase', () => {
  it('[HU-25] proyecta las filas usando los criterios y el total filtrado', async () => {
    const conProfesor = {
      id: 3,
      nombre: 'Ana García',
      numeroDocumento: '200',
      numeroTelefono: '123',
      fechaNacimiento: '2001-04-12',
      email: 'ana@gym.test',
      activo: true,
    };
    const sinProfesor = {
      ...conProfesor,
      id: 5,
      numeroDocumento: '201',
      email: 'ag@gym.test',
    };
    const find = vi.fn<IAlumnoNominaReader['find']>().mockResolvedValue({
      items: [
        { ...conProfesor, profesorId: 8, profesorNombre: 'Martín Pérez' },
        { ...sinProfesor, profesorId: null, profesorNombre: null },
      ],
      total: 7,
    });
    const useCase = new ListAlumnosNominaUseCase({ find });
    const criterios = {
      page: 2,
      limit: 2,
      nombre: ' garcia ',
      activo: false,
      conProfesor: true,
    };

    await expect(useCase.execute(criterios)).resolves.toEqual({
      items: [
        { ...conProfesor, profesorAsignado: { id: 8, nombre: 'Martín Pérez' } },
        { ...sinProfesor, profesorAsignado: null },
      ],
      page: 2,
      limit: 2,
      totalPages: 4,
    });
    expect(find).toHaveBeenCalledExactlyOnceWith(criterios);
  });

  it.each([
    [0, 0],
    [7, 4],
  ])(
    '[HU-25] conserva el total de páginas con una página vacía y %i coincidencias',
    async (total, totalPages) => {
      const find = vi.fn<IAlumnoNominaReader['find']>().mockResolvedValue({
        items: [],
        total,
      });
      const useCase = new ListAlumnosNominaUseCase({ find });
      const criterios = { page: 5, limit: 2, conProfesor: false };

      await expect(useCase.execute(criterios)).resolves.toEqual({
        items: [],
        page: 5,
        limit: 2,
        totalPages,
      });
      expect(find).toHaveBeenCalledExactlyOnceWith(criterios);
    },
  );
});
