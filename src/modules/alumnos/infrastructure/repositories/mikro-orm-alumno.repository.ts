import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import type { BuscarAlumnosAsignadosQuery } from '../../domain/interfaces/alumnos-asignados.query.interface.js';

@Injectable()
export class MikroOrmAlumnoRepository implements IAlumnoRepository {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  findById(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, { populate: ['profesorAsignado'] });
  }

  findByIdIncluyendoBaja(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, {
      populate: ['profesorAsignado'],
      filters: false,
    });
  }

  async listarAsignados(
    query: BuscarAlumnosAsignadosQuery,
  ): Promise<Page<Alumno>> {
    const condicion =
      PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(query.nombre, [
        'nombre',
      ]);
    const qb = this.alumnos
      .createQueryBuilder('alumno')
      .where({ profesorAsignado: query.profesorId, ...condicion })
      .orderBy({ 'alumno.nombre': 'asc', 'alumno.id': 'asc' });

    // El QueryBuilder no aplica los filtros globales: la baja lógica se incluye
    // solo cuando el alcance pide inactivos.
    if (!query.incluirInactivos) {
      qb.andWhere({ activo: true, deletedAt: null });
    }

    PaginationQueryHelper.applyPagination(qb, query);
    const [items, total] = await qb.getResultAndCount();

    return toPage(items, total, query);
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null> {
    return this.alumnos.findOne(
      { usuario: usuarioId, activo: true },
      {
        populate: ['profesorAsignado'],
      },
    );
  }
}
