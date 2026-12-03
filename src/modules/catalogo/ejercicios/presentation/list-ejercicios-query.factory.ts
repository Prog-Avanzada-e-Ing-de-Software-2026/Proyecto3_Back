import type { ListEjerciciosQuery } from '../domain/interfaces/list-ejercicios-query.interface.js';
import type { ListEjerciciosDto } from './dto/list-ejercicios.dto.js';

export class ListEjerciciosQueryFactory {
  static fromDto(dto: ListEjerciciosDto): ListEjerciciosQuery {
    return {
      nombre: dto.nombre,
      categoriaId: dto.categoriaId,
      page: dto.page,
      limit: dto.limit,
    };
  }
}
