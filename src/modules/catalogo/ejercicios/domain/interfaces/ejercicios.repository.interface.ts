import type { EjerciciosPaginados } from './ejercicios-paginados.interface.js';
import type { ListEjerciciosQuery } from './list-ejercicios-query.interface.js';

import type { Ejercicio } from '../entities/ejercicio.entity.js';

export interface IEjerciciosRepository {
  findById(id: number): Promise<Ejercicio | null>;
  /** Resuelve un conjunto de ejercicios vigentes en una sola lectura. */
  findByIds(ids: readonly number[]): Promise<Ejercicio[]>;
  findPage(query: ListEjerciciosQuery): Promise<EjerciciosPaginados>;
}
