import { Inject, Injectable } from '@nestjs/common';
import type { ObjetivoPlan } from '../../domain/entities/objetivo-plan.entity.js';
import type { IObjetivosPlanRepository } from '../../domain/interfaces/objetivos-plan.repository.interface.js';
import { OBJETIVOS_PLAN_REPOSITORY } from '../../objetivos-plan.repository-tokens.js';

@Injectable()
export class FindObjetivoPlanByIdUseCase {
  constructor(
    @Inject(OBJETIVOS_PLAN_REPOSITORY)
    private readonly objetivos: IObjetivosPlanRepository,
  ) {}

  execute(objetivoId: number): Promise<ObjetivoPlan | null> {
    return this.objetivos.findById(objetivoId);
  }
}
