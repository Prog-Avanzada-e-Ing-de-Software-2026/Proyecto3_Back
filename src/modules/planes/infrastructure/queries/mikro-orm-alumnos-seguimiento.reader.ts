import { InjectRepository } from '@mikro-orm/nestjs';
import { sql } from '@mikro-orm/postgresql';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Plan } from '../../domain/entities/plan.entity.js';
import type {
  FilaAlumnoSeguimiento,
  IAlumnosSeguimientoReader,
} from '../../application/use-cases/alumnos-seguimiento.query.interface.js';

/**
 * MikroORM QueryBuilder implementation of the seguimiento reader.
 *
 * Uses entity metadata for table/property resolution. The scalar subquery for
 * the vigente plan's fechaHasta uses a raw SQL fragment because MikroORM
 * QueryBuilder does not support conditional LEFT JOINs with multiple predicates
 * in the ON clause via the condition-object API. The integration test
 * (test/integration/alumnos-seguimiento.spec.ts) guards against schema drift.
 */
@Injectable()
export class MikroOrmAlumnosSeguimientoReader implements IAlumnosSeguimientoReader {
  constructor(
    @InjectRepository(Plan)
    private readonly repositorio: EntityRepository<Plan>,
  ) {}

  async buscar(
    profesorId: number,
    hoy: string,
  ): Promise<FilaAlumnoSeguimiento[]> {
    const em = this.repositorio.getEntityManager();

    // Query 1: active assigned students + vigente plan's fechaHasta
    // Uses a scalar subquery because MikroORM QueryBuilder's leftJoin() does not
    // support multiple ON-clause predicates (deletedAt + fechaDesde + fechaHasta)
    // via the condition-object API. The subquery uses raw SQL with column names
    // that match the entity metadata (see design.md for the limitation note).
    // The `order by fecha_hasta desc` makes the selection deterministic (S2).
    const filasBase = await em
      .createQueryBuilder(Alumno, 'a')
      .select(['a.id', 'a.nombre'])
      .addSelect(
        sql`(select pv.fecha_hasta from plan pv
           where pv.alumno_id = a.id
             and pv.deleted_at is null
             and pv.fecha_desde <= ${hoy}
             and pv.fecha_hasta >= ${hoy}
           order by pv.fecha_hasta desc
           limit 1)`.as('fechaFinVigente'),
      )
      .where({ 'a.profesorAsignado': profesorId })
      .andWhere({ 'a.activo': true })
      .andWhere({ 'a.deletedAt': null })
      .orderBy({ 'a.nombre': 'asc', 'a.id': 'asc' })
      .execute<{ id: number; nombre: string; fechaFinVigente: string | null }[]>();

    if (filasBase.length === 0) return [];

    const ids = filasBase.map((f) => f.id);

    // Query 2: MIN(fechaDesde) of the next future plan per student
    const proximos = await em
      .createQueryBuilder(Plan, 'p')
      .select([sql`p.alumno_id`.as('alumnoId'), sql`min(p.fecha_desde)`.as('fechaInicioSiguientePlan')])
      .where({ 'p.deletedAt': null })
      .andWhere({ 'p.fechaDesde': { $gt: hoy } })
      .andWhere({ 'p.alumno': { $in: ids } })
      .groupBy('p.alumno')
      .execute<{ alumnoId: number; fechaInicioSiguientePlan: string }[]>();

    const proximosMap = new Map(
      proximos.map((r) => [r.alumnoId, r.fechaInicioSiguientePlan]),
    );

    return filasBase.map((row) => ({
      alumnoId: row.id,
      alumnoNombre: row.nombre,
      fechaFinVigente: row.fechaFinVigente ?? null,
      fechaInicioSiguientePlan: proximosMap.get(row.id) ?? null,
    }));
  }
}
