import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { PaginationQueryHelper } from '../../../../../common/infrastructure/queries/pagination-query-helper.js';
import { ObjetivoPlan } from '../../domain/entities/objetivo-plan.entity.js';
import type {
  IObjetivosPlanRepository,
  ListObjetivosPlanQuery,
  ObjetivosPlanPaginados,
} from '../../domain/interfaces/objetivos-plan.repository.interface.js';

/**
 * Adaptador MikroORM del catálogo de objetivos de plan.
 *
 * El filtro global `bajaLogica` excluye los objetivos dados de baja, así que
 * ni la lectura puntual ni la paginada los devuelven.
 */
@Injectable()
export class MikroOrmObjetivosPlanRepository
  implements IObjetivosPlanRepository
{
  constructor(
    @InjectRepository(ObjetivoPlan)
    private readonly objetivos: EntityRepository<ObjetivoPlan>,
  ) {}

  findById(id: number): Promise<ObjetivoPlan | null> {
    return this.objetivos.findOne(id);
  }

  async findPage(
    query: ListObjetivosPlanQuery,
  ): Promise<ObjetivosPlanPaginados> {
    const qb = this.objetivos
      .createQueryBuilder('objetivo')
      .where({ deletedAt: null })
      .orderBy({ nombre: 'asc', id: 'asc' });
    PaginationQueryHelper.applyPagination(qb, query);

    const [items, total] = await qb.getResultAndCount();

    return { items, total };
  }
}
