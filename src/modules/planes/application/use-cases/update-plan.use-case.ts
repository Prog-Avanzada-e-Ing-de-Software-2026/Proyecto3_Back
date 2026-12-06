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

/**
 * Modifica un plan del profesor activo asignado al alumno.
 *
 * Autoriza antes de escribir, bloquea los planes finalizados (RN-14), reutiliza
 * las invariantes del alta y delega el reemplazo de hijos y el solapamiento al
 * puerto transaccional.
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

    if (plan.situacion(fechaHoyArgentina()) === 'finalizado') {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_FINALIZADO',
        'Un plan finalizado no se puede modificar.',
      );
    }

    const alumno = await this.findAlumno.execute(plan.alumno.id);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno del plan no existe.',
      );
    }
    if (!alumno.estaAsignadoA(profesor.id)) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_NO_ASIGNADO',
        'El alumno no está asignado al profesor autenticado.',
      );
    }

    const objetivo = await this.findObjetivo.execute(dto.objetivoId);
    if (objetivo === null) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'OBJETIVO_NO_DISPONIBLE',
        'El objetivo indicado no está disponible.',
      );
    }

    const idsEjercicios = [
      ...new Set([
        ...dto.movilidad,
        ...dto.core,
        ...dto.dias.flatMap((dia) => dia.fuerza),
      ]),
    ];
    const ejercicios = await this.findEjercicios.execute(idsEjercicios);
    const porId = new Map(
      ejercicios.map((ejercicio) => [ejercicio.id, ejercicio]),
    );
    const resolver = (id: number) => {
      const ejercicio = porId.get(id);
      if (ejercicio === undefined) {
        throw new ErrorSemantico(
          'entrada_invalida',
          'EJERCICIO_NO_DISPONIBLE',
          'Uno o más ejercicios indicados no están disponibles.',
        );
      }
      return ejercicio;
    };

    const removidos = plan.actualizar({
      objetivo,
      fechaDesde: dto.fechaDesde,
      cantidadSemanas: dto.cantidadSemanas,
      comentario: dto.comentario ?? null,
      movilidad: dto.movilidad.map(resolver),
      core: dto.core.map(resolver),
      dias: dto.dias.map((dia) => ({ fuerza: dia.fuerza.map(resolver) })),
      prescripcionesSemanales: dto.prescripcionesSemanales.map(
        (prescripcion) => ({
          series: prescripcion.series,
          cantidadObjetivo: prescripcion.cantidadObjetivo,
          rir: prescripcion.rir,
          segundosDeDescanso: prescripcion.segundosDeDescanso,
        }),
      ),
      actorId,
      ahora: new Date(),
    });

    const actualizado = await this.planes.actualizar(plan, removidos);

    const fotos = await resolverFotosDelPlan(actualizado, this.fotoUrl);
    return toPlanDetallado(actualizado, fotos);
  }
}
