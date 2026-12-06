export interface EjercicioDelPlanResult {
  id: number;
  nombre: string;
  orden: number;
  foto: string | null;
}

export interface DiaDelPlanResult {
  orden: number;
  fuerza: EjercicioDelPlanResult[];
}

export interface PrescripcionSemanalResult {
  nroSemana: number;
  series: number;
  cantidadObjetivo: number;
  rir: number;
  segundosDeDescanso: number;
}

export interface PlanRegistradoResult {
  id: number;
  numeroPlan: number;
  fechaRegistro: Date;
  fechaDesde: string;
  fechaHasta: string;
  cantidadSemanas: number;
  comentario: string | null;
  alumno: { id: number; nombre: string };
  profesor: { id: number; nombre: string };
  objetivo: { id: number; nombre: string };
  movilidad: EjercicioDelPlanResult[];
  core: EjercicioDelPlanResult[];
  dias: DiaDelPlanResult[];
  prescripcionesSemanales: PrescripcionSemanalResult[];
}
