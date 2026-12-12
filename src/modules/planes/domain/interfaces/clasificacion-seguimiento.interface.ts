/**
 * Tipos del dominio para clasificar el seguimiento de un alumno. Son
 * independientes de los contratos de aplicación.
 */
export interface EntradaClasificacionSeguimiento {
  fechaFinVigente: string | null;
  fechaInicioSiguientePlan: string | null;
}

export type EstadoSeguimientoDominio = 'sin_plan' | 'por_terminar';

export interface ResultadoClasificacionSeguimiento {
  estado: EstadoSeguimientoDominio;
  fechaFin: string | null;
}
