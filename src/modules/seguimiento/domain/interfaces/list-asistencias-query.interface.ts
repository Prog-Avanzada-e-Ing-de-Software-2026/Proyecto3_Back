import type { FiltrosPeriodo } from './periodo.interface.js';

export interface ListAsistenciasQuery extends FiltrosPeriodo {
  alumnoId: number;
}
