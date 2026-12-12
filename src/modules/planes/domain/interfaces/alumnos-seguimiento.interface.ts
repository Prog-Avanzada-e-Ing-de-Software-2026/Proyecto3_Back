/**
 * Fila del seguimiento de un alumno: identifica al alumno y las fechas que el
 * dominio necesita para clasificarlo.
 */
export interface FilaAlumnoSeguimiento {
  alumnoId: number;
  alumnoNombre: string;
  fechaFinVigente: string | null;
  fechaInicioSiguientePlan: string | null;
}
