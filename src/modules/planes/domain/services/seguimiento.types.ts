/**
 * Domain types for the alumno seguimiento classification (RN-08, RN-40).
 * These types are independent of application-layer contracts.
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
