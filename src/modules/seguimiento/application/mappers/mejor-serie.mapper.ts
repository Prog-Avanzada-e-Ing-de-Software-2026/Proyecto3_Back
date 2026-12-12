import type { SerieParaSeguimiento } from '../../domain/interfaces/serie-para-seguimiento.interface.js';
import type { MejorSerieResult } from '../results/mejor-serie.result.js';

export function toMejorSerie({
  fecha,
  cantidad,
  peso,
}: SerieParaSeguimiento): MejorSerieResult {
  return { fecha, cantidad, peso };
}
