import type { GetEvolucionQuery } from '../../domain/interfaces/get-evolucion-query.interface.js';
import type { SeguimientoEjercicioParamsDto } from '../dto/seguimiento-params.dto.js';
import type { PeriodoSeguimientoDto } from '../dto/periodo-seguimiento.dto.js';

export class GetEvolucionQueryFactory {
  static fromDto(
    params: SeguimientoEjercicioParamsDto,
    dto: PeriodoSeguimientoDto,
  ): GetEvolucionQuery {
    return {
      alumnoId: params.alumnoId,
      ejercicioId: params.ejercicioId,
      desde: dto.fechaDesde,
      hasta: dto.fechaHasta,
      agruparPor: dto.agruparPor ?? 'ninguno',
    };
  }
}
