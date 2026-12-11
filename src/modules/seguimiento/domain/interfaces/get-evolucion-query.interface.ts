import type { FiltrosPeriodo } from './periodo.interface.js';

export interface GetEvolucionQuery extends FiltrosPeriodo {
  alumnoId: number;
  ejercicioId: number;
}
