import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { DiaDelPlan } from '../entities/dia-del-plan.entity.js';
import type { EjercicioPlanificado } from '../value-objects/ejercicio-planificado.vo.js';
import type { PrescripcionSemanal } from '../value-objects/prescripcion-semanal.vo.js';

/**
 * Hijos que la edición deja fuera del agregado y que el puerto debe eliminar.
 */
export interface HijosDelPlanRemovidos {
  ejercicios: EjercicioPlanificado[];
  dias: DiaDelPlan[];
  prescripcionesSemanales: PrescripcionSemanal[];
}

/** Un día existente que se conserva y se reescribe al aplicar la edición. */
export interface DiaReconciliado {
  dia: DiaDelPlan;
  orden: number;
  ejercicios: EjercicioPlanificado[];
}

/**
 * Resultado de reconciliar una edición: los valores ya validados y los hijos que
 * reemplazarán o saldrán del agregado. No muta el plan; `Plan.actualizar` aplica.
 */
export interface EdicionPreparada {
  objetivo: ObjetivoPlan;
  fechaDesde: string;
  fechaHasta: string;
  comentario: string | null;
  movilidad: EjercicioPlanificado[];
  core: EjercicioPlanificado[];
  diasConservados: DiaReconciliado[];
  diasNuevos: DiaDelPlan[];
  prescripcionesSemanales: PrescripcionSemanal[];
  removidos: HijosDelPlanRemovidos;
}
