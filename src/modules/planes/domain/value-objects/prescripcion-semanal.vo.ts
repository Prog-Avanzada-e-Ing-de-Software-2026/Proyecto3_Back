import type { Rel } from '@mikro-orm/core';
import { Entity, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
// oxlint-disable-next-line import/no-cycle -- el plan declara la colección inversa de sus prescripciones.
import { Plan } from '../entities/plan.entity.js';

/**
 * Cantidad a realizar de cada ejercicio en una semana del plan. Todos los
 * ejercicios comparten la progresión, por eso cuelga del plan y no de un
 * ejercicio planificado.
 */
@Entity({ tableName: 'prescripcion_semanal' })
@Unique({ name: 'prescripcion_semanal_plan_semana_unique', properties: ['plan', 'nroSemana'] })
export class PrescripcionSemanal {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'integer' })
  series!: number;

  @Property({ type: 'integer' })
  cantidadObjetivo!: number;

  @Property({ type: 'integer', nullable: true })
  rir: number | null = null;

  @Property({ type: 'integer', nullable: true })
  segundosDeDescanso: number | null = null;

  @Property({ type: 'integer' })
  nroSemana!: number;

  @ManyToOne(() => Plan, {
    fieldName: 'plan_id',
    deleteRule: 'cascade',
  })
  plan!: Rel<Plan>;

  @Property({ columnType: 'timestamptz' })
  createdAt!: Date;

  @Property({ columnType: 'integer', nullable: true })
  createdById: number | null = null;

  @Property({ columnType: 'timestamptz', nullable: true })
  updatedAt: Date | null = null;

  @Property({ columnType: 'integer', nullable: true })
  updatedById: number | null = null;

  @Property({ columnType: 'timestamptz', nullable: true })
  deletedAt: Date | null = null;

  @Property({ columnType: 'integer', nullable: true })
  deletedById: number | null = null;

  static crear(datos: {
    plan: Plan;
    nroSemana: number;
    series: number;
    cantidadObjetivo: number;
    rir: number | null;
    segundosDeDescanso: number | null;
    createdAt: Date;
    createdById: number;
    updatedAt: null;
    updatedById: null;
    deletedAt: null;
    deletedById: null;
  }): PrescripcionSemanal {
    if (
      !Number.isInteger(datos.series) ||
      datos.series < 1 ||
      !Number.isInteger(datos.cantidadObjetivo) ||
      datos.cantidadObjetivo < 1 ||
      (datos.rir !== null &&
        (!Number.isInteger(datos.rir) || datos.rir < 0)) ||
      (datos.segundosDeDescanso !== null &&
        (!Number.isInteger(datos.segundosDeDescanso) ||
          datos.segundosDeDescanso < 0))
    ) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PRESCRIPCION_INVALIDA',
        'Cada prescripción requiere series y cantidad objetivo mayores que cero, y rir y descanso no negativos.',
      );
    }

    return Object.assign(new PrescripcionSemanal(), datos);
  }
}
