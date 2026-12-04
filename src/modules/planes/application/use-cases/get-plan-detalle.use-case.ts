import { Inject, Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { toPlanVigente } from '../mappers/plan-vigente.mapper.js';
import type { PlanVigenteResult } from '../results/plan-vigente.result.js';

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
  ): Promise<PlanVigenteResult> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const plan = await this.planes.findById(planId);

    if (
      plan === null ||
      plan.alumno.deletedAt !== null ||
      !plan.alumno.estaActivo()
    ) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PLAN_NO_ENCONTRADO',
        'El plan indicado no existe.',
      );
    }

    this.validator.asegurarPuedeConsultar(actor, plan.alumno);

    return await toPlanVigente(plan, this.fotoUrl);
  }
}
