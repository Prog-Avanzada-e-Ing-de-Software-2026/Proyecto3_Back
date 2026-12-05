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
// oxlint-disable-next-line import/no-cycle -- el agregado referencia el catálogo de ejercicios.
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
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
import type { CrearPlan, CrearPrescripcionSemanal } from './plan.input.js';

export type SituacionPlan = 'finalizado' | 'vigente' | 'futuro';

const MENSAJE_EJERCICIO_REPETIDO =
  'Un ejercicio no puede repetirse en un mismo día del plan.';

function exigirSinEjerciciosRepetidos(
  movilidad: readonly Ejercicio[],
  core: readonly Ejercicio[],
  dias: readonly { fuerza: readonly Ejercicio[] }[],
): void {
  const idsMovilidad = new Set<number>();
  for (const ejercicio of movilidad) {
    if (idsMovilidad.has(ejercicio.id)) {
      throw new ErrorSemantico('entrada_invalida', 'EJERCICIO_REPETIDO_EN_DIA', MENSAJE_EJERCICIO_REPETIDO);
    }
    idsMovilidad.add(ejercicio.id);
  }

  const idsCore = new Set<number>();
  for (const ejercicio of core) {
    if (idsCore.has(ejercicio.id) || idsMovilidad.has(ejercicio.id)) {
      throw new ErrorSemantico('entrada_invalida', 'EJERCICIO_REPETIDO_EN_DIA', MENSAJE_EJERCICIO_REPETIDO);
    }
    idsCore.add(ejercicio.id);
  }

  // Movilidad y core son compartidos por todos los días, así que cada día parte
  // de ambos y agrega su propia fuerza.
  for (const dia of dias) {
    const delDia = new Set<number>([...idsMovilidad, ...idsCore]);
    for (const ejercicio of dia.fuerza) {
      if (delDia.has(ejercicio.id)) {
        throw new ErrorSemantico('entrada_invalida', 'EJERCICIO_REPETIDO_EN_DIA', MENSAJE_EJERCICIO_REPETIDO);
      }
      delDia.add(ejercicio.id);
    }
  }
}

function esEnteroPositivo(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 1;
}

function esEnteroNoNegativo(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 0;
}

function exigirPrescripcionValida(prescripcion: CrearPrescripcionSemanal): void {
  if (
    !esEnteroPositivo(prescripcion.series) ||
    !esEnteroPositivo(prescripcion.cantidadObjetivo) ||
    !esEnteroNoNegativo(prescripcion.rir) ||
    !esEnteroNoNegativo(prescripcion.segundosDeDescanso)
  ) {
    throw new ErrorSemantico(
      'entrada_invalida',
      'PRESCRIPCION_INVALIDA',
      'Cada prescripción requiere series y cantidad objetivo mayores que cero, y rir y descanso no negativos.',
    );
  }
}

function calcularFechaHasta(fechaDesde: string, cantidadSemanas: number): string {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaDesde);

  if (coincidencia === null) {
    throw new ErrorSemantico('entrada_invalida', 'FECHA_DESDE_INVALIDA', 'La fecha de inicio no es válida.');
  }

  const fecha = new Date(
    Date.UTC(Number(coincidencia[1]), Number(coincidencia[2]) - 1, Number(coincidencia[3])),
  );
  // El rango es inclusivo: el último día entra en el plan.
  fecha.setUTCDate(fecha.getUTCDate() + cantidadSemanas * 7 - 1);

  return fecha.toISOString().slice(0, 10);
}

function normalizarComentario(comentario: string | null | undefined): string | null {
  const normalizado = typeof comentario === 'string' ? comentario.trim() : '';
  return normalizado.length === 0 ? null : normalizado;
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

  /**
   * Situación del plan para una fecha dada, con rango inclusivo: finalizado
   * si terminó antes de hoy, futuro si empieza después y vigente en el resto.
   */
  estaActivo(hoy: string): boolean {
    return this.fechaDesde <= hoy && hoy <= this.fechaHasta;
  }

  situacion(hoy: string): SituacionPlan {
    if (this.estaActivo(hoy)) return 'vigente';
    if (hoy < this.fechaDesde) return 'futuro';
    return 'finalizado';
  }

  /**
   * Único punto de construcción del agregado. Concentra las invariantes del
   * plan y crea sus hijos con el mismo actor e instante de alta.
   *
   * El orden de cada bloque es la posición recibida (1-based) y el rango de
   * fechas es inclusivo. No asigna `numeroPlan`: depende del historial
   * persistido y lo completa la operación de puerto.
   */
  static crear(datos: CrearPlan): Plan {
    const actorId = exigirActor(datos.actorId);
    const momento = exigirMomento(datos.ahora);
    const fechaDesde = exigirFechaCalendario(datos.fechaDesde, 'FECHA_DESDE');

    if (
      !Number.isInteger(datos.cantidadSemanas) ||
      datos.cantidadSemanas < 4 ||
      datos.cantidadSemanas > 12
    ) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'DURACION_FUERA_DE_RANGO',
        'La cantidad de semanas debe estar entre 4 y 12.',
      );
    }

    const dias = datos.dias ?? [];
    if (dias.length < 1 || dias.length > 5) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_DIAS_FUERA_DE_RANGO',
        'El plan debe tener entre 1 y 5 días de fuerza.',
      );
    }

    const movilidad = datos.movilidad ?? [];
    const core = datos.core ?? [];
    if (movilidad.length === 0 || core.length === 0) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_BLOQUE_VACIO',
        'Movilidad y core requieren al menos un ejercicio.',
      );
    }
    if (dias.some((dia) => (dia.fuerza ?? []).length === 0)) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_BLOQUE_VACIO',
        'Cada día requiere al menos un ejercicio de fuerza.',
      );
    }

    exigirSinEjerciciosRepetidos(movilidad, core, dias);

    const prescripciones = datos.prescripcionesSemanales ?? [];
    if (prescripciones.length !== datos.cantidadSemanas) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PRESCRIPCIONES_INCOMPLETAS',
        'Debe enviarse exactamente una prescripción por semana del plan.',
      );
    }
    prescripciones.forEach(exigirPrescripcionValida);

    const plan = new Plan();
    plan.alumno = datos.alumno;
    plan.profesor = datos.profesor;
    plan.objetivo = datos.objetivo;
    plan.fechaDesde = fechaDesde;
    plan.fechaHasta = calcularFechaHasta(fechaDesde, datos.cantidadSemanas);
    plan.fechaRegistro = momento;
    plan.comentario = normalizarComentario(datos.comentario);
    plan.createdAt = momento;
    plan.createdById = actorId;

    const auditoria = (): Record<string, Date | number | null> => ({
      createdAt: momento,
      createdById: actorId,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    });
    const crearEjercicio = (ejercicio: Ejercicio, orden: number): EjercicioPlanificado =>
      Object.assign(new EjercicioPlanificado(), { ejercicio, orden, ...auditoria() });

    plan.movilidad.add(movilidad.map((ejercicio, indice) => crearEjercicio(ejercicio, indice + 1)));
    plan.core.add(core.map((ejercicio, indice) => crearEjercicio(ejercicio, indice + 1)));

    dias.forEach((dia, indice) => {
      const diaPlan = Object.assign(new DiaDelPlan(), {
        plan,
        orden: indice + 1,
        ...auditoria(),
      });
      diaPlan.ejercicios.add(
        dia.fuerza.map((ejercicio, orden) => crearEjercicio(ejercicio, orden + 1)),
      );
      plan.diasPlan.add(diaPlan);
    });

    prescripciones.forEach((prescripcion, indice) => {
      plan.prescripcionesSemanales.add(
        Object.assign(new PrescripcionSemanal(), {
          plan,
          nroSemana: indice + 1,
          ...prescripcion,
          ...auditoria(),
        }),
      );
    });

    return plan;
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
}
