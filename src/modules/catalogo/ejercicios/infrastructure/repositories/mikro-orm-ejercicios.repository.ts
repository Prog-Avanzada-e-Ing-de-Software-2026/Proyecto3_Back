import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { PaginationQueryHelper } from '../../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { EjerciciosPaginados } from '../../domain/interfaces/ejercicios-paginados.interface.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import type { ListEjerciciosQuery } from '../../domain/interfaces/list-ejercicios-query.interface.js';

@Injectable()
export class MikroOrmEjerciciosRepository implements IEjerciciosRepository {
  constructor(
    @InjectRepository(Ejercicio)
    private readonly ejercicios: EntityRepository<Ejercicio>,
  ) {}

  findById(id: number): Promise<Ejercicio | null> {
    return this.ejercicios.findOne(id);
  }

  async findByIds(ids: readonly number[]): Promise<Ejercicio[]> {
    if (ids.length === 0) {
      return [];
    }

    return await this.ejercicios.find({ id: { $in: [...ids] } });
  }

  async findPage(query: ListEjerciciosQuery): Promise<EjerciciosPaginados> {
    const builder = this.ejercicios
      .createQueryBuilder('ejercicio')
      // Trae todas las columnas de Ejercicio para las filas que cumplen el where.
      .select('*')
      .innerJoinAndSelect('ejercicio.categoria', 'categoria')
      .leftJoinAndSelect('ejercicio.material', 'material')
      .innerJoinAndSelect('ejercicio.unidad', 'unidad')
      .where({
        deletedAt: null,
        ...(query.categoriaId === undefined
          ? {}
          : { categoria: query.categoriaId }),
        // El spread agrega al where la búsqueda parcial por nombre. Si el término está vacío, el helper devuelve {}.
        ...PartialMatchQueryHelper.buildPartialMatchCondition<Ejercicio>(
          query.nombre,
          ['nombre'],
        ),
      })
      .orderBy({ nombre: 'asc', id: 'asc' });

    const paginatedQuery = PaginationQueryHelper.applyPagination(
      builder,
      query,
    );
    const [items, total] = await paginatedQuery.getResultAndCount();

    return { items, total };
  }
}
