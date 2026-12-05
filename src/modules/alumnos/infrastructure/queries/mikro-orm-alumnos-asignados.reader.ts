import { InjectRepository } from '@mikro-orm/nestjs';
import type { FilterQuery } from '@mikro-orm/core';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type {
  BuscarAlumnosAsignadosQuery,
  IAlumnosAsignadosReader,
} from '../../application/use-cases/alumnos-asignados.query.interface.js';

/**
 * Lector paginado de los alumnos asignados a un profesor.
 *
 * Por defecto muestra solo los activos y no dados de baja. Con
 * `incluirInactivos` desactiva el filtro global de baja lógica y no exige
 * `activo`, para que el profesor pueda abrir la ficha de un alumno inactivo.
 */
@Injectable()
export class MikroOrmAlumnosAsignadosReader implements IAlumnosAsignadosReader {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  async listar(query: BuscarAlumnosAsignadosQuery): Promise<Page<Alumno>> {
    const condicion = PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(
      query.nombre,
      ['nombre'],
    );
    const where = {
      profesorAsignado: query.profesorId,
      ...condicion,
      ...(query.incluirInactivos
        ? {}
        : { activo: true, deletedAt: null }),
    } as FilterQuery<Alumno>;

    const [items, total] = await this.alumnos.findAndCount(where, {
      orderBy: { nombre: 'asc', id: 'asc' },
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      ...(query.incluirInactivos ? { filters: false } : {}),
    });

    return toPage(items, total, query);
  }
}
