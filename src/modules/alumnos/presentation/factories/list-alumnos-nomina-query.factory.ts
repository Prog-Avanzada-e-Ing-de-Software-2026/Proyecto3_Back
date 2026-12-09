import type { ListAlumnosNominaQuery } from '../../application/use-cases/list-alumnos-nomina.query.interface.js';
import type { ListAlumnosNominaDto } from '../dto/list-alumnos-nomina.dto.js';

export class ListAlumnosNominaQueryFactory {
  static fromDto(dto: ListAlumnosNominaDto): ListAlumnosNominaQuery {
    const { nombre, page, limit, activo, conProfesor } = dto;
    return {
      nombre,
      page,
      limit,
      ...(activo === undefined ? {} : { activo: activo === 'true' }),
      ...(conProfesor === undefined
        ? {}
        : { conProfesor: conProfesor === 'true' }),
    };
  }
}
