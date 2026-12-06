import { InjectRepository } from '@mikro-orm/nestjs';
import type { FilterQuery } from '@mikro-orm/core';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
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
    // Deuda técnica: esta consulta calcula el offset a mano porque `filters: false`
    // (para incluir alumnos dados de baja) no es compatible con el QueryBuilder
    // del `PaginationQueryHelper`. Migrar cuando el helper soporte desactivar el
    // filtro de baja lógica.
    const condicion =
      PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(query.nombre, [
        'nombre',
      ]);
    const where = {
      profesorAsignado: query.profesorId,
      ...condicion,
      ...(query.incluirInactivos ? {} : { activo: true, deletedAt: null }),
    } as FilterQuery<Alumno>;

    const [items, total] = await this.alumnos.findAndCount(where, {
      orderBy: { nombre: 'asc', id: 'asc' },
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      ...(query.incluirInactivos ? { filters: false } : {}),
    });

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
