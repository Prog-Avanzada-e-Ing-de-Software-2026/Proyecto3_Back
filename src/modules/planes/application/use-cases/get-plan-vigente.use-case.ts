import { Inject, Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { resolverFotosDelPlan } from '../mappers/plan-fotos.js';
import { toPlanDetallado } from '../mappers/plan-detallado.mapper.js';
import type { PlanDetalladoResult } from '../results/plan-detallado.result.js';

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
  ): Promise<PlanDetalladoResult> {
    const actor = await this.resolveActor.resolve(usuarioId);

    const alumno = await this.findAlumno.execute(alumnoId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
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

    const fotos = await resolverFotosDelPlan(plan, this.fotoUrl);
    return toPlanDetallado(plan, fotos);
  }

  /** Búsqueda interna para operaciones que ya resolvieron el titular. */
  findVigente(alumnoId: number, fecha: string): Promise<Plan | null> {
    return this.planes.findVigenteByAlumno(alumnoId, fecha);
  }
}
