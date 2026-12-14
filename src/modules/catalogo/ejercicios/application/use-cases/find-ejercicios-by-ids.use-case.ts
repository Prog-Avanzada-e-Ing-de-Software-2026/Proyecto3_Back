import { Inject, Injectable } from '@nestjs/common';
import type { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import { EJERCICIOS_REPOSITORY } from '../../ejercicios.repository-tokens.js';

/**
 * Resuelve un conjunto de ejercicios por identificador en una sola lectura.
 *
 * El filtro global `bajaLogica` excluye los dados de baja: el alta de un plan
 * exige que todos los identificadores pedidos estén vigentes.
 */
@Injectable()
export class FindEjerciciosByIdsUseCase {
  constructor(
    @Inject(EJERCICIOS_REPOSITORY)
    private readonly ejercicios: IEjerciciosRepository,
  ) {}

  execute(ids: readonly number[]): Promise<Ejercicio[]> {
    return this.ejercicios.findByIds(ids);
  }
}
