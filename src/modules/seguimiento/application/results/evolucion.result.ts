import type { MarcaResult } from './marca.result.js';

export interface EvolucionResult {
  series: MarcaResult[];
  primera: MarcaResult | null;
  ultima: MarcaResult | null;
  variacion: { cantidad: number; peso: number | null } | null;
}
