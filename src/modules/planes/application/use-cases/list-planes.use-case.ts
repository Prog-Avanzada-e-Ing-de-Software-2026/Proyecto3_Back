import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ConsultaPlanesValidator } from '../../domain/services/consulta-planes.validator.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import type { ListPlanesDto } from '../../presentation/dto/list-planes.dto.js';
import { toPlanListado } from '../mappers/plan-listado.mapper.js';
import type { PlanListadoResult } from '../results/plan-listado.result.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';

@Injectable()
export class ListPlanesUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly validator: ConsultaPlanesValidator,
    @Inject(PLAN_REPOSITORY)
    private readonly planes: IPlanRepository,
  ) {}

  async execute(
    dto: ListPlanesDto,
    usuarioId: number,
  ): Promise<Page<PlanListadoResult>> {
    const { page, limit, alumnoId } = dto;
    const actor = await this.resolveActor.resolve(usuarioId);

    if (alumnoId !== undefined) {
      const alumno = await this.findAlumno.execute(alumnoId);
      if (alumno === null) {
        throw new ErrorSemantico(
          'no_encontrado',
          'ALUMNO_NO_ENCONTRADO',
          'El alumno indicado no existe.',
        );
      }
      this.validator.asegurarPuedeConsultar(actor, alumno);
    }

    const { items, total, cantidades } = await this.planes.listar({
      actor,
      page,
      limit,
      alumnoId,
    });
    const hoy = fechaHoyArgentina();

    return toPage(
      items.map((plan) => {
        const cantidad = cantidades.get(plan.id) ?? { semanas: 0, dias: 0 };
        return toPlanListado(
          plan,
          hoy,
          cantidad.semanas,
          cantidad.dias,
        );
      }),
      total,
      { page, limit },
    );
  }
}
