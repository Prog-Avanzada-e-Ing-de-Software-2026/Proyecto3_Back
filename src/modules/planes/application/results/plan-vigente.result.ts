export interface EjercicioDelPlanVigenteResult {
  ejercicioId: number;
  nombre: string;
  orden: number;
  foto: string | null;
}

export interface DiaDelPlanVigenteResult {
  orden: number;
  ejercicios: EjercicioDelPlanVigenteResult[];
}

export interface PrescripcionSemanalVigenteResult {
  nroSemana: number;
  series: number;
  cantidadObjetivo: number;
  rir: number | null;
  segundosDeDescanso: number | null;
}

export interface PlanVigenteResult {
  id: number;
  numeroPlan: number;
  fechaDesde: string;
  fechaHasta: string;
  fechaRegistro: string;
  comentario: string | null;
  alumno: { id: number; nombre: string };
  profesorId: number;
  objetivo: { id: number; nombre: string };
  movilidad: EjercicioDelPlanVigenteResult[];
  core: EjercicioDelPlanVigenteResult[];
  dias: DiaDelPlanVigenteResult[];
  prescripcionesSemanales: PrescripcionSemanalVigenteResult[];
}
