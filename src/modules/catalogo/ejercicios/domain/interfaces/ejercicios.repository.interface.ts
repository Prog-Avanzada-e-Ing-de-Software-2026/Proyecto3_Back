import type { EjerciciosPaginados } from './ejercicios-paginados.interface.js';
import type { ListEjerciciosQuery } from './list-ejercicios-query.interface.js';

import type { Ejercicio } from '../entities/ejercicio.entity.js';

export interface IEjerciciosRepository {
  findById(id: number): Promise<Ejercicio | null>;
  findPage(query: ListEjerciciosQuery): Promise<EjerciciosPaginados>;
}
