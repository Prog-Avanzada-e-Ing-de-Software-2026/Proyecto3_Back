import { TransactionContext } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { sql } from '@mikro-orm/postgresql';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Plan } from '../../domain/entities/plan.entity.js';
import type { FilaAlumnoSeguimiento } from '../../domain/interfaces/alumnos-seguimiento.interface.js';
import type {
  ListPlanesQuery,
  PlanesListados,
} from '../../domain/interfaces/list-planes.query.interface.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { PlanQueryHelper } from '../queries/plan-query.helper.js';

/**
 * Namespace del lock de aplicación que serializa las altas de un mismo alumno.
 * Debe reutilizarse en cualquier escritura futura sobre la numeración de planes.
 */
const NAMESPACE_LOCK_PLANES = 1;

// Superficie mínima del driver que necesitamos para el SQL crudo; el tipo
// concreto de la conexión es una unión de firmas incompatibles.
interface RawConnection {
  execute<T = unknown>(
    query: string,
    params?: readonly unknown[],
    method?: 'all' | 'get' | 'run',
    ctx?: unknown,
  ): Promise<T>;
}

/**
 * Adaptador MikroORM del agregado `Plan`.
 *
 * La numeración y el no solapamiento se resuelven dentro de una única
 * transacción: un lock de aplicación por alumno serializa las altas
 * concurrentes y las restricciones de la migración actúan como última defensa.
 */
@Injectable()
export class MikroOrmPlanRepository implements IPlanRepository {
  constructor(
    @InjectRepository(Plan)
    readonly repositorio: EntityRepository<Plan>,
  ) {}

  @Transactional({
    context: (self: MikroOrmPlanRepository) => self.repositorio,
  })
  // Deuda técnica: si la exclusión o el índice único rechazan la escritura en
  // el flush, la excepción de PostgreSQL (23P01/23505) llega como 500. El lock
  // y la comprobación previa evitan el caso habitual; traducir esas violaciones
  // a 409 queda como mejora de robustez.
  async registrar(plan: Plan): Promise<Plan> {
    // `TransactionContext` resuelve el EntityManager de la transacción abierta
    // por el decorador, aunque el repositorio se haya creado sobre un fork que
    // no propaga el contexto por sí mismo.
    const em =
      TransactionContext.getEntityManager() ??
      this.repositorio.getEntityManager();
    const ctx = em.getTransactionContext();
    const connection = em.getConnection() as unknown as RawConnection;
    const alumnoId = plan.alumno.id;

    await connection.execute(
      'select pg_advisory_xact_lock(?, ?)',
      [NAMESPACE_LOCK_PLANES, alumnoId],
      'all',
      ctx,
    );

    const [filaNumero] = await connection.execute<{ maximo: string | null }[]>(
      'select max(numero_plan)::text as maximo from plan where alumno_id = ?',
      [alumnoId],
      'all',
      ctx,
    );
    plan.asignarNumero(Number(filaNumero?.maximo ?? 0) + 1);

    const [filaSolape] = await connection.execute<{ total: string }[]>(
      `select count(*)::text as total from plan
       where alumno_id = ? and deleted_at is null
         and fecha_desde <= ? and fecha_hasta >= ?`,
      [alumnoId, plan.fechaHasta, plan.fechaDesde],
      'all',
      ctx,
    );
    if (Number(filaSolape.total) > 0) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_SOLAPADO',
        'El período del plan se solapa con otro plan vigente del alumno.',
      );
    }

    em.persist(plan);
    await em.flush();

    return plan;
  }

  @Transactional({
    context: (self: MikroOrmPlanRepository) => self.repositorio,
  })
  async save(plan: Plan): Promise<void> {
    const em = this.repositorio.getEntityManager();
    em.persist(plan);
    await em.flush();
  }

  async listar(query: ListPlanesQuery): Promise<PlanesListados> {
    const qb = this.repositorio
      .createQueryBuilder('plan')
      .where('plan.deleted_at is null');

    for (const relacion of PlanQueryHelper.populateListado()) {
      qb.leftJoinAndSelect(`plan.${relacion}`, relacion);
    }

    if (query.actor.tipo === 'alumno') {
      qb.andWhere('plan.alumno_id = ?', [query.actor.id]);
    } else {
      qb.andWhere('alumno.profesor_asignado_id = ?', [query.actor.id]);
    }
    if (query.alumnoId !== undefined) {
      qb.andWhere('plan.alumno_id = ?', [query.alumnoId]);
    }

    qb.orderBy({ 'plan.fechaDesde': 'desc', 'plan.id': 'desc' });
    PaginationQueryHelper.applyPagination(qb, query);

    const [items, total] = await qb.getResultAndCount();
    const cantidades = new Map(
      items.map((plan) => [
        plan.id,
        {
          semanas: plan.prescripcionesSemanales.getItems().length,
          dias: plan.diasPlan.getItems().length,
        },
      ]),
    );

    return { items, total, cantidades };
  }

  async buscarSeguimiento(
    profesorId: number,
    hoy: string,
  ): Promise<FilaAlumnoSeguimiento[]> {
    const em = this.repositorio.getEntityManager();

    // El plan vigente se resuelve con un subquery escalar porque el QueryBuilder
    // no admite varias condiciones en el ON de un LEFT JOIN por la API de
    // condiciones. El orden determinista desempata por la fecha de fin mayor.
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
      .execute<
        { id: number; nombre: string; fechaFinVigente: string | null }[]
      >();

    if (filasBase.length === 0) return [];

    const ids = filasBase.map((fila) => fila.id);

    const proximos = await em
      .createQueryBuilder(Plan, 'p')
      .select([
        sql`p.alumno_id`.as('alumnoId'),
        sql`min(p.fecha_desde)`.as('fechaInicioSiguientePlan'),
      ])
      .where({ 'p.deletedAt': null })
      .andWhere({ 'p.fechaDesde': { $gt: hoy } })
      .andWhere({ 'p.alumno': { $in: ids } })
      .groupBy('p.alumno')
      .execute<{ alumnoId: number; fechaInicioSiguientePlan: string }[]>();

    const proximosMap = new Map(
      proximos.map((fila) => [fila.alumnoId, fila.fechaInicioSiguientePlan]),
    );

    return filasBase.map((fila) => ({
      alumnoId: fila.id,
      alumnoNombre: fila.nombre,
      fechaFinVigente: fila.fechaFinVigente ?? null,
      fechaInicioSiguientePlan: proximosMap.get(fila.id) ?? null,
    }));
  }

  findVigenteByAlumno(alumnoId: number, hoy: string): Promise<Plan | null> {
    return this.repositorio.findOne(
      {
        alumno: alumnoId,
        fechaDesde: { $lte: hoy },
        fechaHasta: { $gte: hoy },
      },
      {
        populate: PlanQueryHelper.populateDetalle(),
      },
    );
  }

  findById(planId: number): Promise<Plan | null> {
    return this.repositorio.findOne(planId, {
      populate: PlanQueryHelper.populateDetalle(),
    });
  }
}
