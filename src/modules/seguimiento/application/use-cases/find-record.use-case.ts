import { AuthorizeSeguimientoService } from '../services/authorize-seguimiento.service.js';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindEjercicioByIdUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicio-by-id.use-case.js';
import { ListSeriesEjercicioUseCase } from '../../../entrenamientos/application/use-cases/list-series-ejercicio.use-case.js';
import { toMejorSerie } from '../mappers/mejor-serie.mapper.js';
import { MejorSerieDomainService } from '../../domain/services/mejor-serie.domain-service.js';

import type { FindRecordQuery } from '../../domain/interfaces/find-record-query.interface.js';
import type { RecordResult } from '../results/record.result.js';

@Injectable()
export class FindRecordUseCase {
  constructor(
    private readonly authorizeSeguimiento: AuthorizeSeguimientoService,
    private readonly findEjercicio: FindEjercicioByIdUseCase,
    private readonly listSeries: ListSeriesEjercicioUseCase,
  ) {}

  async execute(
    query: FindRecordQuery,
    usuarioId: number,
  ): Promise<RecordResult> {
    await this.authorizeSeguimiento.authorize(query.alumnoId, usuarioId);

    const ejercicio = await this.findEjercicio.execute(query.ejercicioId);
    if (!ejercicio)
      throw new ErrorSemantico(
        'no_encontrado',
        'EJERCICIO_NO_ENCONTRADO',
        'El ejercicio solicitado no está disponible.',
      );
    const datos = await this.listSeries.execute(query.alumnoId, ejercicio.id);
    const record = MejorSerieDomainService.seleccionar(datos);
    // `&&` solo ejecuta `toMejorSerie(record)` si `record` existe; si no, devuelve ese valor vacío.
    return { record: record && toMejorSerie(record) };
  }
}
