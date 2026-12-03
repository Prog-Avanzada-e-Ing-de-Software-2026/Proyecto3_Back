import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { toPlanListado } from '../mappers/plan-listado.mapper.js';
import type { PlanListadoResult } from '../results/plan-listado.result.js';
import { PLANES_LISTADOS_READER } from '../../planes.repository-tokens.js';
import type { IPlanesListadosReader } from './list-planes.query.interface.js';

@Injectable()
export class ListPlanesUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    @Inject(PLANES_LISTADOS_READER)
    private readonly planes: IPlanesListadosReader,
  ) {}

  async execute(
    pagination: { page: number; limit: number },
    usuarioId: number,
  ): Promise<Page<PlanListadoResult>> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const { items, total } = await this.planes.listar({ actor, ...pagination });

    return toPage(items.map(toPlanListado), total, pagination);
  }
}
