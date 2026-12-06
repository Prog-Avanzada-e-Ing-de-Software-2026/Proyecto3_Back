import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Plan } from '../entities/plan.entity.js';

export interface ListPlanesQuery {
  readonly actor: ActorConPerfil;
  readonly page: number;
  readonly limit: number;
  readonly alumnoId?: number;
  /** El listado general se limita a los planes del propio autor (RN-13). */
  readonly soloPropios: boolean;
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
