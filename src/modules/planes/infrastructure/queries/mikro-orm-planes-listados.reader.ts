import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { Plan } from '../../domain/entities/plan.entity.js';
import type {
  IPlanesListadosReader,
  ListPlanesQuery,
  PlanesListados,
} from '../../application/use-cases/list-planes.query.interface.js';

/**
 * Lector paginado de los planes del actor.
 *
 * El profesor ve los planes de los alumnos que siguen asignados a él; el alumno
 * ve los propios. Se excluyen los planes y alumnos dados de baja.
 */
@Injectable()
export class MikroOrmPlanesListadosReader implements IPlanesListadosReader {
  constructor(
    @InjectRepository(Plan)
    private readonly planes: EntityRepository<Plan>,
  ) {}

  async listar(query: ListPlanesQuery): Promise<PlanesListados> {
    const qb = this.planes
      .createQueryBuilder('plan')
      .select(['plan.id'])
      .leftJoin('plan.alumno', 'alumno')
      .where('plan.deleted_at is null')
      .andWhere('alumno.deleted_at is null')
      .andWhere('alumno.activo = true');

    if (query.actor.tipo === 'alumno') {
      qb.andWhere('plan.alumno_id = ?', [query.actor.id]);
    } else {
      qb.andWhere('alumno.profesor_asignado_id = ?', [query.actor.id]);
      if (query.alumnoId === undefined) {
        qb.andWhere('plan.profesor_id = ?', [query.actor.id]);
      }
    }
    if (query.alumnoId !== undefined) {
      qb.andWhere('plan.alumno_id = ?', [query.alumnoId]);
    }

    qb.orderBy({ 'plan.fechaDesde': 'desc', 'plan.id': 'desc' });
    PaginationQueryHelper.applyPagination(qb, query);

    const [filas, total] = await qb.getResultAndCount();
    const ids = filas.map((fila) => fila.id);
    if (ids.length === 0) return { items: [], total };

    const planes = (await this.planes.find(
      { id: { $in: ids } },
      {
        populate: [
          'alumno',
          'profesor',
          'objetivo',
          'prescripcionesSemanales',
          'diasPlan',
        ],
      },
    )) as Plan[];
    const porId = new Map(planes.map((plan) => [plan.id, plan]));
    const items = ids
      .map((id) => porId.get(id))
      .filter((plan): plan is Plan => plan !== undefined);

    return { items, total };
  }
}
