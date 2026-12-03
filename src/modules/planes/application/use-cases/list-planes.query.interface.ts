import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Plan } from '../../domain/entities/plan.entity.js';

export interface ListPlanesQuery {
  readonly actor: ActorConPerfil;
  readonly page: number;
  readonly limit: number;
  readonly alumnoId?: number;
}

export interface PlanesListados {
  items: Plan[];
  total: number;
}

/**
 * Puerto de lectura del listado de planes del actor. Devuelve los agregados de
 * la página y el total filtrado; el caso de uso los proyecta.
 */
export interface IPlanesListadosReader {
  listar(query: ListPlanesQuery): Promise<PlanesListados>;
}
