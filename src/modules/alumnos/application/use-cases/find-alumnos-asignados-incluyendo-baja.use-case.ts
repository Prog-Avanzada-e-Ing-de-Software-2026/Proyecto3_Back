import { Inject, Injectable } from '@nestjs/common';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';

@Injectable()
export class FindAlumnosAsignadosIncluyendoBajaUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: Pick<
      IAlumnoRepository,
      'findAllAsignadosIncluyendoBaja'
    >,
  ) {}

  execute(profesorId: number) {
    return this.alumnos.findAllAsignadosIncluyendoBaja(profesorId);
  }
}
