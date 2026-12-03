import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../../common/application/pagination/pagination.mapper.js';
import type { IObjetivosPlanRepository } from '../../domain/interfaces/objetivos-plan.repository.interface.js';
import { OBJETIVOS_PLAN_REPOSITORY } from '../../objetivos-plan.repository-tokens.js';
import { toObjetivoPlanListado } from '../mappers/objetivo-plan-listado.mapper.js';
import type { ObjetivoPlanListadoResult } from '../results/objetivo-plan-listado.result.js';

@Injectable()
export class ListObjetivosPlanUseCase {
  constructor(
    @Inject(OBJETIVOS_PLAN_REPOSITORY)
    private readonly objetivos: IObjetivosPlanRepository,
  ) {}

  async execute(pagination: {
    page: number;
    limit: number;
  }): Promise<Page<ObjetivoPlanListadoResult>> {
    const { items, total } = await this.objetivos.findPage(pagination);

    return toPage(items.map(toObjetivoPlanListado), total, pagination);
  }
}
