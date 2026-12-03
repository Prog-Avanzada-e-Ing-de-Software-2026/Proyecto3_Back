export interface PlanListadoResult {
  id: number;
  numeroPlan: number;
  objetivo: { id: number; nombre: string };
  alumno: { id: number; nombre: string };
  fechaDesde: string;
  fechaHasta: string;
  cantidadSemanas: number;
  cantidadDias: number;
}
