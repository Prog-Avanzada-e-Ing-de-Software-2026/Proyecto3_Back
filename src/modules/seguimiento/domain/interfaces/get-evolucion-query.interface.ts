import type { FiltrosPeriodo } from './filtros-periodo.interface.js';

export interface GetEvolucionQuery extends FiltrosPeriodo {
  alumnoId: number;
  ejercicioId: number;
}
