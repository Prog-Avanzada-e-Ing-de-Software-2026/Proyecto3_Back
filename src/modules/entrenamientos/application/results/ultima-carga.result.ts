import type { SerieRealizadaResult } from './entrenamiento-detalle.result.js';

export interface UltimaCargaResult {
  fecha: Date;
  series: SerieRealizadaResult[];
}
