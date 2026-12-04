import type { Plan } from '../../domain/entities/plan.entity.js';
import type { PlanListadoResult } from '../results/plan-listado.result.js';

export function toPlanListado(plan: Plan, hoy: string): PlanListadoResult {
  return {
    id: plan.id,
    numeroPlan: plan.numeroPlan,
    objetivo: { id: plan.objetivo.id, nombre: plan.objetivo.nombre },
    alumno: { id: plan.alumno.id, nombre: plan.alumno.nombre },
    profesor: { id: plan.profesor.id, nombre: plan.profesor.nombre },
    fechaDesde: plan.fechaDesde,
    fechaHasta: plan.fechaHasta,
    cantidadSemanas: plan.prescripcionesSemanales.getItems().length,
    cantidadDias: plan.diasPlan.getItems().length,
    situacion: plan.situacion(hoy),
  };
}
