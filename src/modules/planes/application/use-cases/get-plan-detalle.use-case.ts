import { Inject, Injectable } from '@nestjs/common';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { resolverFotosDelPlan } from '../mappers/plan-fotos.js';
import { toPlanDetallado } from '../mappers/plan-detallado.mapper.js';
import type { PlanDetalladoResult } from '../results/plan-detallado.result.js';

/**
 * Consulta un plan por identificador con la misma estructura del plan vigente.
 *
 * Autoriza antes de mapear: un plan ajeno no se revela.
 */
@Injectable()
export class GetPlanDetalleUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly validator: ConsultaPlanesValidator,
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    planId: number,
    usuarioId: number,
  ): Promise<PlanDetalladoResult> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const plan = await this.planes.findById(planId);

    if (plan === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PLAN_NO_ENCONTRADO',
        'El plan indicado no existe.',
      );
    }

    this.validator.asegurarPuedeConsultar(actor, plan.alumno);

    const fotos = await resolverFotosDelPlan(plan, this.fotoUrl);
    return toPlanDetallado(plan, fotos, fechaHoyArgentina());
  }
}
