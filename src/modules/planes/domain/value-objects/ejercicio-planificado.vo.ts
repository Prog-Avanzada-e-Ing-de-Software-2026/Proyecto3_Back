import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  Index,
  ManyToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
// oxlint-disable-next-line import/no-cycle -- el catálogo vuelve al VO a través del plan y los entrenamientos.
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';

/**
 * Inclusión de un ejercicio en un bloque del plan, en una posición determinada.
 */
@Entity({ tableName: 'ejercicio_planificado' })
@Index({
  name: 'ejercicio_planificado_ejercicio_index',
  properties: ['ejercicio'],
})
export class EjercicioPlanificado {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'integer' })
  orden!: number;

  @ManyToOne(() => Ejercicio, {
    fieldName: 'ejercicio_id',
    deleteRule: 'restrict',
  })
  ejercicio!: Rel<Ejercicio>;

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
    ejercicio: Ejercicio;
    orden: number;
    createdAt: Date;
    createdById: number;
    updatedAt: null;
    updatedById: null;
    deletedAt: null;
    deletedById: null;
  }): EjercicioPlanificado {
    return Object.assign(new EjercicioPlanificado(), datos);
  }
}
