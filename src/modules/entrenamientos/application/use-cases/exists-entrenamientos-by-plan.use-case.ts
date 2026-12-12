import { Inject, Injectable } from '@nestjs/common';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';

/**
 * Indica si un plan tiene entrenamientos asociados. Lo consume el módulo de
 * planes para impedir la baja de un plan utilizado (RN-15).
 */
@Injectable()
export class ExistsEntrenamientosByPlanUseCase {
  constructor(
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  execute(planId: number): Promise<boolean> {
    return this.entrenamientos.existsByPlan(planId);
  }
}
