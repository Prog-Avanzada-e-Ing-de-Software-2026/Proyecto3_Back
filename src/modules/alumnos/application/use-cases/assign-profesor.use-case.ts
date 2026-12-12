import { Inject, Injectable } from '@nestjs/common';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindProfesorByIdIncluyendoBajaUseCase } from '../../../profesores/application/use-cases/find-profesor-by-id-incluyendo-baja.use-case.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { getEstadoAlumnoParaAsignacion } from '../helpers/estado-alumno-para-asignacion.helper.js';
import type { ProfesorAsignadoResult } from '../results/profesor-asignado.result.js';

@Injectable()
export class AssignProfesorUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: Pick<
      IAlumnoRepository,
      'findByIdIncluyendoBajaAisladoConProfesor' | 'assignProfesor'
    >,
    private readonly buscarProfesor: FindProfesorByIdIncluyendoBajaUseCase,
  ) {}

  async execute(
    alumnoId: number,
    profesorId: number,
    actorId: number,
  ): Promise<ProfesorAsignadoResult> {
    const actor = exigirActor(actorId);
    const alumno =
      await this.alumnos.findByIdIncluyendoBajaAisladoConProfesor(alumnoId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno no existe.',
      );
    }

    const profesor = await this.buscarProfesor.execute(profesorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor no existe.',
      );
    }

    const esperado = getEstadoAlumnoParaAsignacion(alumno, profesor);
    alumno.asignarProfesor(profesor);

    if (esperado.alumno.profesorAsignadoId !== profesor.id) {
      alumno.updatedAt = new Date();
      alumno.updatedById = actor;
    }

    if (!(await this.alumnos.assignProfesor(alumno, esperado))) {
      throw new ConflictoEstadoError();
    }

    return {
      id: alumno.id,
      mensaje: 'El profesor fue asignado correctamente.',
    };
  }
}
