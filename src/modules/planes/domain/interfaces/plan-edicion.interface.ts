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
