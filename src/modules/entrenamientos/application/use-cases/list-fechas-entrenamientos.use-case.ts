import { Inject, Injectable } from '@nestjs/common';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { PeriodoEntrenamientos } from '../../domain/interfaces/periodo-entrenamientos.interface.js';

@Injectable()
export class ListFechasEntrenamientosUseCase {
  constructor(
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  execute(alumnoId: number, periodo: PeriodoEntrenamientos) {
    return this.entrenamientos.findFechasEntrenamientos(alumnoId, periodo);
  }
}
