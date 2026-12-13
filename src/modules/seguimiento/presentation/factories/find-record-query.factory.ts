import type { FindRecordQuery } from '../../domain/interfaces/find-record-query.interface.js';
import type { SeguimientoEjercicioParamsDto } from '../dto/seguimiento-params.dto.js';

export class FindRecordQueryFactory {
  static fromDto(params: SeguimientoEjercicioParamsDto): FindRecordQuery {
    return { alumnoId: params.alumnoId, ejercicioId: params.ejercicioId };
  }
}
