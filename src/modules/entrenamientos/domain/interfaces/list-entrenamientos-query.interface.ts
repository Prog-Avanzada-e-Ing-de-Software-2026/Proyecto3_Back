import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';

export interface ListEntrenamientosQuery extends Partial<Periodo> {
  page: number;
  limit: number;
}
