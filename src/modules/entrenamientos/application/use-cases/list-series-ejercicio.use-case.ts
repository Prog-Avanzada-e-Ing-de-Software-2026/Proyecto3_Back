import { Inject, Injectable } from '@nestjs/common';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { PeriodoEntrenamientos } from '../../domain/interfaces/periodo-entrenamientos.interface.js';

@Injectable()
export class ListSeriesEjercicioUseCase {
  constructor(
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  execute(
    alumnoId: number,
    ejercicioId: number,
    periodo?: PeriodoEntrenamientos,
  ) {
    return this.entrenamientos.findSeriesEjercicio(
      alumnoId,
      ejercicioId,
      periodo,
    );
  }
}
