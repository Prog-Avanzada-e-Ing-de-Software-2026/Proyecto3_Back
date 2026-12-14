import { Inject, Injectable } from '@nestjs/common';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';

@Injectable()
export class FindAlumnoActivoByUsuarioIdUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY) private readonly alumnos: IAlumnoRepository,
  ) {}

  execute(usuarioId: number): Promise<Alumno | null> {
    return this.alumnos.findActivoByUsuarioId(usuarioId);
  }
}
