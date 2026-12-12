import { Inject, Injectable } from '@nestjs/common';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';

@Injectable()
export class ListFechasEntrenamientosUseCase {
  constructor(
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  execute(alumnoId: number, periodo: Periodo) {
    return this.entrenamientos.findFechasEntrenamientos(alumnoId, periodo);
  }
}
