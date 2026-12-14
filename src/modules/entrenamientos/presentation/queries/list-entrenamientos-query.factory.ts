import { EntradaInvalidaException } from '../../../../common/presentation/validation/entrada-invalida.exception.js';
import type { PaginacionConRangoDeFechasDto } from '../../../../common/presentation/dto/paginacion-con-rango-de-fechas.dto.js';
import type { ListEntrenamientosQuery } from '../../domain/interfaces/list-entrenamientos-query.interface.js';

export class ListEntrenamientosQueryFactory {
  static fromDto(dto: PaginacionConRangoDeFechasDto): ListEntrenamientosQuery {
    const { fechaDesde, fechaHasta, page, limit } = dto;
    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      throw new EntradaInvalidaException([
        {
          campo: 'fechaHasta',
          mensaje:
            'La fecha hasta debe ser igual o posterior a la fecha desde.',
        },
      ]);
    }
    return { page, limit, desde: fechaDesde, hasta: fechaHasta };
  }
}
