import { Inject, Injectable } from '@nestjs/common';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { FindObjetivoPlanByIdUseCase } from '../../../catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import type { UpdatePlanDto } from '../../presentation/dto/update-plan.dto.js';
import { toPlanDetallado } from '../mappers/plan-detallado.mapper.js';
import { resolverFotosDelPlan } from '../mappers/plan-fotos.js';
import type { PlanDetalladoResult } from '../results/plan-detallado.result.js';
import { resolverReferenciasDelPlan } from '../services/resolver-referencias-plan.js';

/**
 * Modifica un plan del profesor activo asignado al alumno.
 *
 * Autoriza antes de evaluar la editabilidad, delega RN-14 en la raíz del
 * agregado, reutiliza las invariantes del alta, escribe la auditoría de la
 * edición desde aplicación y tolera el fallo de las fotos.
 */
@Injectable()
export class UpdatePlanUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly findObjetivo: FindObjetivoPlanByIdUseCase,
    private readonly findEjercicios: FindEjerciciosByIdsUseCase,
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    planId: number,
    dto: UpdatePlanDto,
    actorId: number,
  ): Promise<PlanDetalladoResult> {
    const profesor = await this.profesorActivo.execute(actorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'prohibido',
        'PROFESOR_NO_ACTIVO',
        'La operación requiere un perfil de profesor activo.',
      );
    }

    const plan = await this.planes.findById(planId);
    if (plan === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PLAN_NO_ENCONTRADO',
        'El plan indicado no existe.',
      );
    }

    // Autorizar primero: un profesor ajeno no debe conocer si el plan está finalizado.
    const alumno = await this.findAlumno.execute(plan.alumno.id);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno del plan no existe.',
      );
    }
    if (!alumno.puedeAlterarPlan(profesor)) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_NO_ASIGNADO',
        'El alumno no está asignado al profesor autenticado.',
      );
    }

    const referencias = await resolverReferenciasDelPlan(
      dto.objetivoId,
      dto.movilidad,
      dto.core,
      dto.dias,
      this.findObjetivo,
      this.findEjercicios,
    );

    const instanteDeEdicion = new Date();
    const fechaDeNegocio = fechaHoyArgentina(instanteDeEdicion);
    const removidos = plan.actualizar({
      objetivo: referencias.objetivo,
      fechaDesde: dto.fechaDesde,
      cantidadSemanas: dto.cantidadSemanas,
      comentario: dto.comentario ?? null,
      movilidad: dto.movilidad.map(referencias.resolverEjercicio),
      core: dto.core.map(referencias.resolverEjercicio),
      dias: dto.dias.map((dia) => ({
        id: dia.id,
        fuerza: dia.fuerza.map(referencias.resolverEjercicio),
      })),
      prescripcionesSemanales: dto.prescripcionesSemanales.map(
        (prescripcion) => ({
          series: prescripcion.series,
          cantidadObjetivo: prescripcion.cantidadObjetivo,
          rir: prescripcion.rir,
          segundosDeDescanso: prescripcion.segundosDeDescanso,
        }),
      ),
      fechaDeNegocio,
      actorId,
      instanteDeEdicion,
    });

    // La auditoría de la edición la escribe el flujo de aplicación.
    plan.updatedAt = instanteDeEdicion;
    plan.updatedById = actorId;
    for (const dia of plan.diasPlan.getItems()) {
      if (dia.id !== undefined) {
        dia.updatedAt = instanteDeEdicion;
        dia.updatedById = actorId;
      }
    }

    const fotos = await resolverFotosDelPlan(plan, this.fotoUrl).catch(
      () => new Map<number, string | null>(),
    );

    const actualizado = await this.planes.actualizar(plan, removidos);
    return toPlanDetallado(actualizado, fotos, fechaDeNegocio);
  }
}
