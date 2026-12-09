import { describe, expect, it, vi } from 'vitest';
import type { IAlumnoNominaReader } from './list-alumnos-nomina.query.interface.js';
import { ListAlumnosNominaQuery } from './list-alumnos-nomina.query.js';

describe('ListAlumnosNominaQuery', () => {
  it('[HU-25] normaliza filtros y proyecta las filas usando el total filtrado', async () => {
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
    const query = new ListAlumnosNominaQuery({ find });

    await expect(
      query.execute({ page: 2, limit: 2, nombre: ' garcia ', activo: 'true' }),
    ).resolves.toEqual({
      items: [
        { ...conProfesor, profesorAsignado: { id: 8, nombre: 'Martín Pérez' } },
        { ...sinProfesor, profesorAsignado: null },
      ],
      page: 2,
      limit: 2,
      totalPages: 4,
    });
    expect(find).toHaveBeenCalledExactlyOnceWith({
      page: 2,
      limit: 2,
      nombre: ' garcia ',
      activo: true,
      conProfesor: undefined,
    });
  });

  it.each([
    [
      { activo: 'false', conProfesor: 'true' },
      { activo: false, conProfesor: true },
    ],
    [{ conProfesor: 'false' }, { activo: undefined, conProfesor: false }],
  ] as const)(
    '[HU-25] conserva los filtros explícitos y la respuesta vacía (%j)',
    async (dto, filtros) => {
      const find = vi.fn<IAlumnoNominaReader['find']>().mockResolvedValue({
        items: [],
        total: 0,
      });
      const query = new ListAlumnosNominaQuery({ find });

      await expect(
        query.execute({ page: 1, limit: 10, ...dto }),
      ).resolves.toEqual({
        items: [],
        page: 1,
        limit: 10,
        totalPages: 0,
      });
      expect(find).toHaveBeenCalledExactlyOnceWith({
        page: 1,
        limit: 10,
        nombre: undefined,
        ...filtros,
      });
    },
  );
});
