import { DecimalType } from '@mikro-orm/core';
import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  Index,
  ManyToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { SerieInput } from '../interfaces/entrenamiento.input.js';
// oxlint-disable-next-line import/no-cycle -- el ejercicio realizado declara la colección inversa de sus series.
import { EjercicioRealizado } from '../entities/ejercicio-realizado.entity.js';

/**
 * Ejecución única de un ejercicio. La cantidad se interpreta según la unidad
 * del ejercicio; el peso es opcional y puede ser cero.
 */
@Entity({ tableName: 'serie' })
@Index({
  name: 'serie_ejercicio_realizado_index',
  properties: ['ejercicioRealizado'],
})
export class Serie {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'integer' })
  readonly cantidad!: number;

  @Property({
    type: new DecimalType('number'),
    columnType: 'numeric(6,2)',
    nullable: true,
  })
  readonly peso: number | null = null;

  @ManyToOne(() => EjercicioRealizado, {
    fieldName: 'ejercicio_realizado_id',
    deleteRule: 'cascade',
  })
  ejercicioRealizado!: Rel<EjercicioRealizado>;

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

  static crear(
    ejercicioRealizado: EjercicioRealizado,
    { cantidad, peso = null }: SerieInput,
  ): Serie {
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'CANTIDAD_SERIE_INVALIDA',
        'La cantidad debe ser un entero mayor o igual a 1.',
      );
    }

    if (peso !== null && (!Number.isFinite(peso) || peso < 0)) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PESO_SERIE_INVALIDO',
        'El peso debe ser un número finito mayor o igual a 0.',
      );
    }

    return Object.assign(new Serie(), { ejercicioRealizado, cantidad, peso });
  }
}
