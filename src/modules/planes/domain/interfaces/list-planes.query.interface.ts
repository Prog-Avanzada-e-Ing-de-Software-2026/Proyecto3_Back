import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Plan } from '../entities/plan.entity.js';

export interface ListPlanesQuery {
  readonly actor: ActorConPerfil;
  readonly page: number;
  readonly limit: number;
  readonly alumnoId?: number;
}

export interface PlanCantidades {
  semanas: number;
  dias: number;
}

export interface PlanesListados {
  items: Plan[];
  total: number;
  cantidades: Map<number, PlanCantidades>;
}
