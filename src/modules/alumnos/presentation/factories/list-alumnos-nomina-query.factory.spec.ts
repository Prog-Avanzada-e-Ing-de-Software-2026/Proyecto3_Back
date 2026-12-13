import { describe, expect, it } from 'vitest';
import { ListAlumnosNominaDto } from '../dto/list-alumnos-nomina.dto.js';
import { ListAlumnosNominaQueryFactory } from './list-alumnos-nomina-query.factory.js';

describe('ListAlumnosNominaQueryFactory', () => {
  it.each([
    [
      { activo: 'true', conProfesor: 'false' },
      { activo: true, conProfesor: false },
    ],
    [
      { activo: 'false', conProfesor: 'true' },
      { activo: false, conProfesor: true },
    ],
    [{ activo: 'false' }, { activo: false }],
    [{ conProfesor: 'false' }, { conProfesor: false }],
  ] as const)(
    '[HU-25] traduce los filtros sin completar los omitidos (%j)',
    (entrada, filtros) => {
      const datos = { nombre: ' garcia ', page: 2, limit: 5 };
      expect(
        ListAlumnosNominaQueryFactory.fromDto({ ...datos, ...entrada }),
      ).toStrictEqual({ ...datos, ...filtros });
    },
  );

  it('[HU-25] conserva la paginación por defecto del DTO sin agregar filtros', () => {
    expect(
      ListAlumnosNominaQueryFactory.fromDto(new ListAlumnosNominaDto()),
    ).toStrictEqual({ page: 1, limit: 10, nombre: undefined });
  });
});
