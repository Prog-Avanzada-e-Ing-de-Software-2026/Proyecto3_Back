import type { ObjetivoPlan } from '../entities/objetivo-plan.entity.js';

export interface ListObjetivosPlanQuery {
  readonly page: number;
  readonly limit: number;
}

export interface ObjetivosPlanPaginados {
  items: ObjetivoPlan[];
  total: number;
}

export interface IObjetivosPlanRepository {
  /** Excluye los objetivos dados de baja a través del filtro global. */
  findById(id: number): Promise<ObjetivoPlan | null>;
  findPage(query: ListObjetivosPlanQuery): Promise<ObjetivosPlanPaginados>;
}
