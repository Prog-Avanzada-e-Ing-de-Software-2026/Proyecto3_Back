import type { EntrenamientoResumenResult } from './entrenamiento-resumen.result.js';

export interface SerieRealizadaResult {
  cantidad: number;
  peso: number | null;
}

export interface EjercicioRealizadoResult {
  nombre: string;
  categoria: string;
  foto: string | null;
  series: SerieRealizadaResult[];
}

export interface EntrenamientoDetalleResult extends EntrenamientoResumenResult {
  comentario: string | null;
  ejercicios: EjercicioRealizadoResult[];
}
