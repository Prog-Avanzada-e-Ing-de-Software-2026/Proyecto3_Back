import { Collection } from '@mikro-orm/core';
import type { Rel } from '@mikro-orm/core';
import {
  Entity,
  Index,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  exigirActor,
  exigirMomento,
} from '../../../../common/domain/validaciones.js';
// oxlint-disable-next-line import/no-cycle -- el alumno declara la colección inversa de sus planes.
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
// oxlint-disable-next-line import/no-cycle -- el profesor declara la colección inversa de sus planes.
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
// oxlint-disable-next-line import/no-cycle -- el objetivo declara la colección inversa de sus planes.
import { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
// oxlint-disable-next-line import/no-cycle -- el entrenamiento referencia al plan vigente.
import { Entrenamiento } from '../../../entrenamientos/domain/entities/entrenamiento.entity.js';
// oxlint-disable-next-line import/no-cycle -- el día del plan declara el lado propietario de la relación.
import { DiaDelPlan } from './dia-del-plan.entity.js';
// oxlint-disable-next-line import/no-cycle -- la prescripción semanal declara el lado propietario de la relación.
import { PrescripcionSemanal } from '../value-objects/prescripcion-semanal.vo.js';
// oxlint-disable-next-line import/no-cycle -- el catálogo vuelve al plan a través de los entrenamientos.
import { EjercicioPlanificado } from '../value-objects/ejercicio-planificado.vo.js';
export type SituacionPlan = 'finalizado' | 'vigente' | 'futuro';

/**
 * Raíz del agregado Plan: la planificación mensual que un profesor arma para un
 * alumno. El estado (vigente, futuro, finalizado) no se persiste: se calcula a
 * partir de las fechas.
 */
@Entity({ tableName: 'plan' })
@Index({ name: 'plan_alumno_id_index', properties: ['alumno'] })
@Index({ name: 'plan_profesor_id_index', properties: ['profesor'] })
export class Plan {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ columnType: 'date' })
  fechaDesde!: string;

  @Property({ columnType: 'date' })
  fechaHasta!: string;

  @Property({ type: 'integer' })
  numeroPlan!: number;

  @Property({ columnType: 'timestamptz' })
  fechaRegistro!: Date;

  @Property({ type: 'text', nullable: true })
  comentario: string | null = null;

  @ManyToOne(() => Alumno, {
    fieldName: 'alumno_id',
    deleteRule: 'restrict',
  })
  alumno!: Rel<Alumno>;

  @ManyToOne(() => Profesor, {
    fieldName: 'profesor_id',
    deleteRule: 'restrict',
  })
  profesor!: Rel<Profesor>;

  @ManyToOne(() => ObjetivoPlan, {
    fieldName: 'objetivo_id',
    deleteRule: 'restrict',
  })
  objetivo!: Rel<ObjetivoPlan>;

  @ManyToMany({
    entity: () => EjercicioPlanificado,
    pivotTable: 'plan_movilidad',
    joinColumn: 'plan_id',
    inverseJoinColumn: 'ejercicio_planificado_id',
    orderBy: { orden: 'asc', id: 'asc' },
  })
  movilidad = new Collection<EjercicioPlanificado>(this);

  @ManyToMany({
    entity: () => EjercicioPlanificado,
    pivotTable: 'plan_core',
    joinColumn: 'plan_id',
    inverseJoinColumn: 'ejercicio_planificado_id',
    orderBy: { orden: 'asc', id: 'asc' },
  })
  core = new Collection<EjercicioPlanificado>(this);

  @OneToMany(() => DiaDelPlan, (diaDelPlan) => diaDelPlan.plan)
  diasPlan = new Collection<DiaDelPlan>(this);

  @OneToMany(
    () => PrescripcionSemanal,
    (prescripcionSemanal) => prescripcionSemanal.plan,
  )
  prescripcionesSemanales = new Collection<PrescripcionSemanal>(this);

  @OneToMany(() => Entrenamiento, (entrenamiento) => entrenamiento.plan)
  entrenamientos = new Collection<Entrenamiento>(this);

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

  /** Indica si el período del plan incluye la fecha, con extremos inclusivos. */
  estaActivo(hoy: string): boolean {
    return this.fechaDesde <= hoy && hoy <= this.fechaHasta;
  }

  /**
   * Situación del plan para una fecha dada, con rango inclusivo: finalizado
   * si terminó antes de hoy, futuro si empieza después y vigente en el resto.
   */
  situacion(hoy: string): SituacionPlan {
    if (this.estaActivo(hoy)) return 'vigente';
    if (hoy < this.fechaDesde) return 'futuro';
    return 'finalizado';
  }

  /**
   * Indica si el período del plan se solapa con el rango dado, con extremos
   * inclusivos (RN-09). La garantía atómica del alta sigue en el puerto
   * `registrar`; este método expresa la misma regla en el dominio.
   */
  abarcaRangoDeFechas(fechaDesde: string, fechaHasta: string): boolean {
    return this.fechaDesde <= fechaHasta && fechaDesde <= this.fechaHasta;
  }

  /** Completa el número que asigna la operación de puerto según el historial. */
  asignarNumero(numero: number): void {
    if (!Number.isInteger(numero) || numero < 1) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'NUMERO_PLAN_INVALIDO',
        'El número de plan debe ser un entero mayor o igual a 1.',
      );
    }

    this.numeroPlan = numero;
  }

  /**
   * Registra la baja lógica del plan con su auditoría, sin borrar la fila ni
   * tocar los entrenamientos asociados.
   */
  darDeBaja(actorId: number, momento: Date): void {
    if (this.deletedAt !== null) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_YA_DADO_DE_BAJA',
        'El plan ya está dado de baja.',
      );
    }

    const instante = exigirMomento(momento);
    const actor = exigirActor(actorId);

    this.deletedAt = instante;
    this.deletedById = actor;
    this.updatedAt = instante;
    this.updatedById = actor;
  }
}
