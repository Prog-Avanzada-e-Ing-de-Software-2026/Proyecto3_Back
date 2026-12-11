import type { SerieRegistrada } from '../../domain/interfaces/serie-registrada.interface.js';
import type { MarcaResult } from '../results/marca.result.js';

export function toMarca({
  fecha,
  cantidad,
  peso,
}: SerieRegistrada): MarcaResult {
  return { fecha, cantidad, peso };
}
