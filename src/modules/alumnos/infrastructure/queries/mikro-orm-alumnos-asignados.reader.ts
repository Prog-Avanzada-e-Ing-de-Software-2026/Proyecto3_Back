import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type {
  BuscarAlumnosAsignadosQuery,
  IAlumnosAsignadosReader,
} from '../../application/use-cases/alumnos-asignados.query.interface.js';

/**
 * Lector paginado de los alumnos activos asignados a un profesor.
 *
 * El filtro global `bajaLogica` excluye los alumnos dados de baja; además se
 * exige `activo` para que el listado coincida con el estado del dominio.
 */
@Injectable()
export class MikroOrmAlumnosAsignadosReader implements IAlumnosAsignadosReader {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  async listar(query: BuscarAlumnosAsignadosQuery): Promise<Page<Alumno>> {
    const qb = this.alumnos
      .createQueryBuilder('alumno')
      .where({
        deletedAt: null,
        profesorAsignado: query.profesorId,
        activo: true,
      });

    const condicion = PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(
      query.nombre,
      ['nombre'],
    );
    if (Object.keys(condicion).length > 0) {
      qb.andWhere(condicion);
    }

    qb.orderBy({ nombre: 'asc', id: 'asc' });
    PaginationQueryHelper.applyPagination(qb, query);

    const [items, total] = await qb.getResultAndCount();

    return toPage(items, total, query);
  }
}
