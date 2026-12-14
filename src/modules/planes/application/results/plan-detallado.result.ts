import type { SituacionPlan } from '../../domain/entities/plan.entity.js';

export type { SituacionPlan };

export interface EjercicioDelPlanDetalladoResult {
  ejercicioId: number;
  nombre: string;
  orden: number;
  foto: string | null;
}

export interface DiaDelPlanDetalladoResult {
  id: number;
  orden: number;
  ejercicios: EjercicioDelPlanDetalladoResult[];
}

export interface PrescripcionSemanalVigenteResult {
  nroSemana: number;
  series: number;
  cantidadObjetivo: number;
  rir: number | null;
  segundosDeDescanso: number | null;
}

export interface PlanDetalladoResult {
  id: number;
  numeroPlan: number;
  fechaDesde: string;
  fechaHasta: string;
  situacion: SituacionPlan;
  fechaRegistro: string;
  comentario: string | null;
  alumno: { id: number; nombre: string };
  profesorId: number;
  objetivo: { id: number; nombre: string };
  movilidad: EjercicioDelPlanDetalladoResult[];
  core: EjercicioDelPlanDetalladoResult[];
  dias: DiaDelPlanDetalladoResult[];
  prescripcionesSemanales: PrescripcionSemanalVigenteResult[];
}
