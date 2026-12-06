import { Inject, Injectable } from '@nestjs/common';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';

/**
 * Distingue un alumno inexistente de uno dado de baja. Lo usa el alta de plan
 * para responder `404` o `409` según corresponda.
 */
@Injectable()
export class FindAlumnoByIdIncluyendoBajaUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY) private readonly alumnos: IAlumnoRepository,
  ) {}

  execute(alumnoId: number): Promise<Alumno | null> {
    return this.alumnos.findByIdIncluyendoBaja(alumnoId);
  }
}
