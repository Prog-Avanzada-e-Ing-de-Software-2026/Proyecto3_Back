import { Inject, Injectable } from '@nestjs/common';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { SerieRegistrada } from '../../domain/interfaces/serie-registrada.interface.js';

export type { SerieRegistrada } from '../../domain/interfaces/serie-registrada.interface.js';

@Injectable()
export class ListSeriesEjercicioUseCase {
  constructor(
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  execute(
    alumnoId: number,
    ejercicioId: number,
    periodo?: Periodo,
  ): Promise<SerieRegistrada[]> {
    return this.entrenamientos.findSeriesEjercicio(
      alumnoId,
      ejercicioId,
      periodo,
    );
  }
}
