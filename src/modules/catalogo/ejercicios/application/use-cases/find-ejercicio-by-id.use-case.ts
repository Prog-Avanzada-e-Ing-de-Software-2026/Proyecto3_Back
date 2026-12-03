import { Inject, Injectable } from '@nestjs/common';
import type { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import { EJERCICIOS_REPOSITORY } from '../../ejercicios.repository-tokens.js';

@Injectable()
export class FindEjercicioByIdUseCase {
  constructor(
    @Inject(EJERCICIOS_REPOSITORY)
    private readonly ejercicios: IEjerciciosRepository,
  ) {}

  execute(id: number): Promise<Ejercicio | null> {
    return this.ejercicios.findById(id);
  }
}
