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
  exigirFechaCalendario,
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
import type { ActualizarPlanDatos } from '../interfaces/plan.input.js';
import { PlanValidator } from '../services/plan.validator.js';
export type SituacionPlan = 'finalizado' | 'vigente' | 'futuro';

/**
 * Hijos que la edición deja fuera del agregado y que el puerto debe eliminar.
 */
export interface HijosDelPlanRemovidos {
  ejercicios: EjercicioPlanificado[];
  dias: DiaDelPlan[];
  prescripcionesSemanales: PrescripcionSemanal[];
}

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
   * Valida que el plan pueda darse de baja. La regla vive en la raíz; el flujo
   * de aplicación completa la auditoría y persiste.
   */
  asegurarPuedeDarseDeBaja(tieneEntrenamientos: boolean): void {
    if (this.deletedAt !== null) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_YA_DADO_DE_BAJA',
        'El plan ya está dado de baja.',
      );
    }

    if (tieneEntrenamientos) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_CON_ENTRENAMIENTOS',
        'No se puede eliminar un plan con entrenamientos asociados.',
      );
    }
  }

  /**
   * Aplica una edición del plan conservando identidad, alumno, número, fecha de
   * registro y entrenamientos. Devuelve los hijos que quedaron fuera del
   * agregado para que el puerto los elimine.
   */
  actualizar(datos: ActualizarPlanDatos): HijosDelPlanRemovidos {
    const validator = new PlanValidator();
    const actor = exigirActor(datos.actorId);
    const momento = exigirMomento(datos.ahora);
    const fechaDesde = exigirFechaCalendario(datos.fechaDesde, 'FECHA_DESDE');
    const movilidad = datos.movilidad ?? [];
    const core = datos.core ?? [];
    const dias = datos.dias ?? [];
    const prescripciones = datos.prescripcionesSemanales ?? [];

    if (this.situacion(datos.hoy) === 'finalizado') {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_FINALIZADO',
        'Un plan finalizado no se puede modificar.',
      );
    }

    validator.validarComposicion(
      movilidad,
      core,
      dias,
      prescripciones,
      datos.cantidadSemanas,
    );

    const fechaHasta = validator.calcularFechaHasta(
      fechaDesde,
      datos.cantidadSemanas,
    );
    const comentario = validator.normalizarComentario(datos.comentario);
    const auditoria = {
      createdAt: momento,
      createdById: actor,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    } as const;

    // Se construyen y validan todos los hijos nuevos antes de tocar el agregado.
    const nuevasMovilidad = movilidad.map((ejercicio, indice) =>
      EjercicioPlanificado.crear({
        ejercicio,
        orden: indice + 1,
        ...auditoria,
      }),
    );
    const nuevoCore = core.map((ejercicio, indice) =>
      EjercicioPlanificado.crear({
        ejercicio,
        orden: indice + 1,
        ...auditoria,
      }),
    );

    const diasActuales = this.diasPlan
      .getItems()
      .slice()
      .sort((a, b) => a.orden - b.orden);
    const diasPorId = new Map(
      diasActuales
        .filter((dia) => dia.id !== undefined)
        .map((dia) => [dia.id, dia]),
    );
    const idsUsados = new Set<number>();
    const diasConservados: {
      dia: DiaDelPlan;
      orden: number;
      ejercicios: EjercicioPlanificado[];
    }[] = [];
    const diasNuevos: DiaDelPlan[] = [];

    dias.forEach((dia, indice) => {
      const orden = indice + 1;
      if (dia.id !== undefined) {
        const existente = diasPorId.get(dia.id);
        if (existente === undefined) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'DIA_NO_PERTENECE_AL_PLAN',
            'El día indicado no pertenece al plan.',
          );
        }
        if (idsUsados.has(dia.id)) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'DIA_REPETIDO',
            'Un día no puede repetirse en el plan.',
          );
        }
        idsUsados.add(dia.id);
        diasConservados.push({
          dia: existente,
          orden,
          ejercicios: dia.fuerza.map((ejercicio, posicion) =>
            EjercicioPlanificado.crear({
              ejercicio,
              orden: posicion + 1,
              ...auditoria,
            }),
          ),
        });
        return;
      }

      diasNuevos.push(
        DiaDelPlan.crear({
          plan: this,
          orden,
          fuerza: dia.fuerza,
          ...auditoria,
        }),
      );
    });

    const nuevasPrescripciones = prescripciones.map(
      (prescripcion, indice) =>
        PrescripcionSemanal.crear({
          plan: this,
          nroSemana: indice + 1,
          ...prescripcion,
          ...auditoria,
        }),
    );

    const removidos: HijosDelPlanRemovidos = {
      ejercicios: [
        ...this.movilidad.getItems(),
        ...this.core.getItems(),
        ...diasConservados.flatMap(({ dia }) => dia.ejercicios.getItems()),
      ],
      dias: diasActuales.filter((dia) => !idsUsados.has(dia.id)),
      prescripcionesSemanales: [...this.prescripcionesSemanales.getItems()],
    };
    for (const dia of removidos.dias) {
      removidos.ejercicios.push(...dia.ejercicios.getItems());
    }

    // Recién ahora se aplica, con todos los valores ya validados.
    this.objetivo = datos.objetivo;
    this.fechaDesde = fechaDesde;
    this.fechaHasta = fechaHasta;
    this.comentario = comentario;
    this.movilidad.set(nuevasMovilidad);
    this.core.set(nuevoCore);
    this.diasPlan.set([
      ...diasConservados.map(({ dia, orden, ejercicios }) => {
        dia.orden = orden;
        dia.ejercicios.set(ejercicios);
        return dia;
      }),
      ...diasNuevos,
    ]);
    this.prescripcionesSemanales.set(nuevasPrescripciones);

    return removidos;
  }
}
