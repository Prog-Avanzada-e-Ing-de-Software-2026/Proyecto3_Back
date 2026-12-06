import { Inject, Injectable } from '@nestjs/common';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { FindObjetivoPlanByIdUseCase } from '../../../catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { CreatePlanDto } from '../../presentation/dto/create-plan.dto.js';
import { PlanFactory } from '../../domain/factories/plan.factory.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { resolverFotosDelPlan } from '../mappers/plan-fotos.js';
import { toPlanRegistrado } from '../mappers/plan-registrado.mapper.js';
import type { PlanRegistradoResult } from '../results/plan-registrado.result.js';

/**
 * Registra un plan para un alumno activo asignado al profesor autenticado.
 *
 * Resuelve el actor y las referencias a través de los casos de uso dueños de
 * cada agregado, construye el agregado con `PlanFactory.crear` y delega la numeración y
 * el no solapamiento al puerto de persistencia.
 */
@Injectable()
export class CreatePlanUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly findObjetivo: FindObjetivoPlanByIdUseCase,
    private readonly findEjercicios: FindEjerciciosByIdsUseCase,
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    dto: CreatePlanDto,
    actorId: number,
  ): Promise<PlanRegistradoResult> {
    const profesor = await this.profesorActivo.execute(actorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'prohibido',
        'PROFESOR_NO_ACTIVO',
        'La operación requiere un perfil de profesor activo.',
      );
    }

    const alumno = await this.findAlumno.execute(dto.alumnoId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }
    const elegibilidad = alumno.elegibilidadParaPlan(profesor.id);
    if (alumno.deletedAt !== null || elegibilidad === 'no_activo') {
      throw new ErrorSemantico(
        'conflicto',
        'ALUMNO_NO_ACTIVO',
        'El alumno indicado está dado de baja.',
      );
    }
    if (elegibilidad === 'no_asignado') {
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

    const plan = PlanFactory.crear({
      alumno,
      profesor,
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

    // Si el almacenamiento falla, el alta sigue con las fotos en null para no
    // dejar el plan persistido sin respuesta ni romper el registro.
    const fotos = await resolverFotosDelPlan(plan, this.fotoUrl).catch(
      () => new Map<number, string | null>(),
    );
    const registrado = await this.planes.registrar(plan);

    return toPlanRegistrado(registrado, fotos);
  }
}
