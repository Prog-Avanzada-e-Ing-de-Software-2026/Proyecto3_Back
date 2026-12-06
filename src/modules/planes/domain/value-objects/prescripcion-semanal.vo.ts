import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  ManyToOne,
  PrimaryKey,
  Property,
  Unique,
} from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
// oxlint-disable-next-line import/no-cycle -- el plan declara la colección inversa de sus prescripciones.
import { Plan } from '../entities/plan.entity.js';

interface DatosPrescripcion {
  series: number;
  cantidadObjetivo: number;
  rir: number;
  segundosDeDescanso: number;
}

/**
 * Cantidad a realizar de cada ejercicio en una semana del plan. Todos los
 * ejercicios comparten la progresión, por eso cuelga del plan y no de un
 * ejercicio planificado.
 */
@Entity({ tableName: 'prescripcion_semanal' })
@Unique({
  name: 'prescripcion_semanal_plan_semana_unique',
  properties: ['plan', 'nroSemana'],
})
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
    rir: number;
    segundosDeDescanso: number;
    createdAt: Date;
    createdById: number;
    updatedAt: null;
    updatedById: null;
    deletedAt: null;
    deletedById: null;
  }): PrescripcionSemanal {
    const prescripcion = Object.assign(new PrescripcionSemanal(), datos);
    prescripcion.validarDatos();
    return prescripcion;
  }

  actualizar(datos: DatosPrescripcion & {
    updatedAt: Date;
    updatedById: number;
  }): void {
    this.series = datos.series;
    this.cantidadObjetivo = datos.cantidadObjetivo;
    this.rir = datos.rir;
    this.segundosDeDescanso = datos.segundosDeDescanso;
    this.validarDatos();
    this.updatedAt = datos.updatedAt;
    this.updatedById = datos.updatedById;
  }

  private validarDatos(): void {
    const { series, cantidadObjetivo, rir, segundosDeDescanso } = this;
    if (
      typeof series !== 'number' ||
      !Number.isInteger(series) ||
      series < 1 ||
      typeof cantidadObjetivo !== 'number' ||
      !Number.isInteger(cantidadObjetivo) ||
      cantidadObjetivo < 1 ||
      typeof rir !== 'number' ||
      !Number.isInteger(rir) ||
      rir < 0 ||
      typeof segundosDeDescanso !== 'number' ||
      !Number.isInteger(segundosDeDescanso) ||
      segundosDeDescanso < 0
    ) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PRESCRIPCION_INVALIDA',
        'Cada prescripción requiere series y cantidad objetivo mayores que cero, y rir y descanso no negativos.',
      );
    }
  }
}
