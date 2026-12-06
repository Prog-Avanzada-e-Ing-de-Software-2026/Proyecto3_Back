import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ExistsEntrenamientosByPlanUseCase } from '../../../entrenamientos/application/use-cases/exists-entrenamientos-by-plan.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';

/**
 * Da de baja lógica un plan del profesor activo asignado al alumno.
 *
 * Autoriza antes de escribir, impide la baja de un plan con entrenamientos
 * asociados (RN-15) y delega la persistencia transaccional al puerto.
 */
@Injectable()
export class DeletePlanUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly existeEntrenamiento: ExistsEntrenamientosByPlanUseCase,
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
  ) {}

  async execute(planId: number, actorId: number): Promise<void> {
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

    if (await this.existeEntrenamiento.execute(planId)) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_CON_ENTRENAMIENTOS',
        'No se puede eliminar un plan con entrenamientos asociados.',
      );
    }

    plan.darDeBaja(actorId, new Date());
    await this.planes.eliminar(plan);
  }
}
