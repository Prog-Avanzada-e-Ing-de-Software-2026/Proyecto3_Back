import type { FiltrosPeriodo } from './filtros-periodo.interface.js';

export interface ListAsistenciasQuery extends FiltrosPeriodo {
  alumnoId: number;
}
