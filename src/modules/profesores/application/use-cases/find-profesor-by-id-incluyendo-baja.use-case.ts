import { Inject, Injectable } from '@nestjs/common';
import type { Profesor } from '../../domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';

@Injectable()
export class FindProfesorByIdIncluyendoBajaUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: Pick<
      IProfesorRepository,
      'findByIdIncluyendoBaja'
    >,
  ) {}

  execute(id: number): Promise<Profesor | null> {
    return this.profesores.findByIdIncluyendoBaja(id);
  }
}
