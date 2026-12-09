import { raw } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import type { AlumnoNominaData } from '../../application/results/alumno-nomina-data.interface.js';
import type { IAlumnoNominaReader } from '../../application/use-cases/alumno-nomina-reader.interface.js';
import type { ListAlumnosNominaQuery } from '../../application/use-cases/list-alumnos-nomina.query.interface.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';

@Injectable()
export class MikroOrmAlumnoNominaReader implements IAlumnoNominaReader {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  async find(query: ListAlumnosNominaQuery) {
    const qb = this.alumnos
      .createQueryBuilder('alumno')
      .innerJoin('alumno.usuario', 'usuario')
      .leftJoin('alumno.profesorAsignado', 'profesor')
      .where(
        PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(
          query.nombre,
          ['nombre'],
        ),
      )
      .select([
        'alumno.id',
        'alumno.nombre',
        'alumno.activo',
        raw('??', ['alumno.numero_documento']).as('numeroDocumento'),
        raw('??', ['alumno.numero_telefono']).as('numeroTelefono'),
        raw("to_char(??, 'YYYY-MM-DD')", ['alumno.fecha_nacimiento']).as(
          'fechaNacimiento',
        ),
        'usuario.email',
        raw('??', ['profesor.id']).as('profesorId'),
        raw('??', ['profesor.nombre']).as('profesorNombre'),
      ])
      .orderBy({ 'alumno.nombre': 'asc', 'alumno.id': 'asc' });

    if (query.activo !== undefined) {
      qb.andWhere({ activo: query.activo });
    }
    if (query.conProfesor !== undefined) {
      qb.andWhere({
        profesorAsignado: query.conProfesor ? { $ne: null } : null,
      });
    }

    PaginationQueryHelper.applyPagination(qb, query);
    const items = await qb.execute<AlumnoNominaData[]>('all', false);
    const total = await qb.getCount();
    return { items, total };
  }
}
