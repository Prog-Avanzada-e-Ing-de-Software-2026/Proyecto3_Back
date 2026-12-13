import type { ListAsistenciasQuery } from '../../domain/interfaces/list-asistencias-query.interface.js';
import type { SeguimientoParamsDto } from '../dto/seguimiento-params.dto.js';
import type { PeriodoSeguimientoDto } from '../dto/periodo-seguimiento.dto.js';

export class ListAsistenciasQueryFactory {
  static fromDto(
    params: SeguimientoParamsDto,
    dto: PeriodoSeguimientoDto,
  ): ListAsistenciasQuery {
    return {
      alumnoId: params.alumnoId,
      desde: dto.fechaDesde,
      hasta: dto.fechaHasta,
      agruparPor: dto.agruparPor ?? 'ninguno',
    };
  }
}
