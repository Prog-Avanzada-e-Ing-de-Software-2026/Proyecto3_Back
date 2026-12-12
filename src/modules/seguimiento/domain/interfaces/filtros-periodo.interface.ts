import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';

export type Agrupamiento = 'ninguno' | 'semana' | 'mes';

export interface FiltrosPeriodo extends Partial<Periodo> {
  agruparPor: Agrupamiento;
}
