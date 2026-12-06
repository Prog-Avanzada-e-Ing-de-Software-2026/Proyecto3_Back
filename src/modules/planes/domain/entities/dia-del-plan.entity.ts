import { Collection } from '@mikro-orm/core';
import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  ManyToMany,
  ManyToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
// oxlint-disable-next-line import/no-cycle -- el plan declara la colección inversa de sus días.
import { Plan } from './plan.entity.js';
// oxlint-disable-next-line import/no-cycle -- el catálogo vuelve al día a través del plan y los entrenamientos.
import { EjercicioPlanificado } from '../value-objects/ejercicio-planificado.vo.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';

/**
 * Bloque de fuerza de una jornada del plan. Tiene identidad propia dentro del
 * plan y no existe fuera de él.
 */
@Entity({ tableName: 'dia_del_plan' })
export class DiaDelPlan {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'integer' })
  orden!: number;

  @ManyToOne(() => Plan, {
    fieldName: 'plan_id',
    deleteRule: 'cascade',
  })
  plan!: Rel<Plan>;

  @ManyToMany({
    entity: () => EjercicioPlanificado,
    pivotTable: 'dia_del_plan_ejercicio',
    joinColumn: 'dia_del_plan_id',
    inverseJoinColumn: 'ejercicio_planificado_id',
    orderBy: { orden: 'asc', id: 'asc' },
  })
  ejercicios = new Collection<EjercicioPlanificado>(this);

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
    orden: number;
    fuerza: readonly Ejercicio[];
    createdAt: Date;
    createdById: number;
    updatedAt: null;
    updatedById: null;
    deletedAt: null;
    deletedById: null;
  }): DiaDelPlan {
    const dia = Object.assign(new DiaDelPlan(), {
      plan: datos.plan,
      orden: datos.orden,
      createdAt: datos.createdAt,
      createdById: datos.createdById,
      updatedAt: datos.updatedAt,
      updatedById: datos.updatedById,
      deletedAt: datos.deletedAt,
      deletedById: datos.deletedById,
    });
    dia.ejercicios.add(
      datos.fuerza.map((ejercicio, indice) =>
        EjercicioPlanificado.crear({
          ejercicio,
          orden: indice + 1,
          createdAt: datos.createdAt,
          createdById: datos.createdById,
          updatedAt: datos.updatedAt,
          updatedById: datos.updatedById,
          deletedAt: datos.deletedAt,
          deletedById: datos.deletedById,
        }),
      ),
    );
    return dia;
  }
}
