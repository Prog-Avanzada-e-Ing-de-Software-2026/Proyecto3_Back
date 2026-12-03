import { Inject, Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { toPlanVigente } from '../mappers/plan-vigente.mapper.js';
import type { PlanVigenteResult } from '../results/plan-vigente.result.js';

/**
 * Consulta el plan que abarca la fecha actual para el alumno titular o su
 * profesor asignado.
 *
 * Autoriza antes de leer: la existencia de un plan ajeno no se revela.
 */
@Injectable()
export class GetPlanVigenteUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly validator: ConsultaPlanesValidator,
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    alumnoId: number,
    usuarioId: number,
  ): Promise<PlanVigenteResult> {
    const actor = await this.resolveActor.resolve(usuarioId);

    const alumno = await this.findAlumno.execute(alumnoId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }
    if (!alumno.estaActivo() || alumno.deletedAt !== null) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_NO_ACTIVO',
        'El alumno indicado no está activo.',
      );
    }

    this.validator.asegurarPuedeConsultar(actor, alumno);

    const plan = await this.planes.findVigenteByAlumno(
      alumnoId,
      fechaHoyArgentina(),
    );
    if (plan === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PLAN_VIGENTE_NO_ENCONTRADO',
        'El alumno no tiene un plan vigente.',
      );
    }

    return await toPlanVigente(plan, this.fotoUrl);
  }
}
