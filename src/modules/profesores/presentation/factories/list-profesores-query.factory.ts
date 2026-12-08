import type { ListProfesoresQuery } from '../../domain/interfaces/list-profesores.query.js';
import type { ListProfesoresDto } from '../dto/list-profesores.dto.js';

export class ListProfesoresQueryFactory {
  static fromDto(dto: ListProfesoresDto): ListProfesoresQuery {
    const { nombre, estado, page, limit } = dto;
    return {
      nombre,
      page,
      limit,
      ...(estado === undefined ? {} : { activo: estado === 'activo' }),
    };
  }
}
