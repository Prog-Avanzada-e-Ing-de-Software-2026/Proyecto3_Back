import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { MejorSerieResult } from './mejor-serie.result.js';

export interface EvolucionResult {
  series: (MejorSerieResult & { intervalo?: Periodo })[];
  primera: MejorSerieResult | null;
  ultima: MejorSerieResult | null;
}
