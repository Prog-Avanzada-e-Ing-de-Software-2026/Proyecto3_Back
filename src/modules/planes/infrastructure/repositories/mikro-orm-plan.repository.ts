import { TransactionContext } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Transactional } from '@mikro-orm/decorators/legacy';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';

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

  @Transactional({ context: (self: MikroOrmPlanRepository) => self.repositorio })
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

  findVigenteByAlumno(alumnoId: number, hoy: string): Promise<Plan | null> {
    return this.repositorio.findOne(
      {
        alumno: alumnoId,
        fechaDesde: { $lte: hoy },
        fechaHasta: { $gte: hoy },
      },
      {
        populate: [
          'alumno',
          'profesor',
          'objetivo',
          'movilidad.ejercicio',
          'core.ejercicio',
          'diasPlan.ejercicios.ejercicio',
          'prescripcionesSemanales',
        ],
      },
    );
  }

  findById(planId: number): Promise<Plan | null> {
    return this.repositorio.findOne(planId, {
      populate: [
        'alumno',
        'alumno.profesorAsignado',
        'profesor',
        'objetivo',
        'movilidad.ejercicio',
        'core.ejercicio',
        'diasPlan.ejercicios.ejercicio',
        'prescripcionesSemanales',
      ],
    });
  }
}
