import type { EjerciciosPaginados } from './ejercicios-paginados.interface.js';
import type { ListEjerciciosQuery } from './list-ejercicios-query.interface.js';

export interface IEjerciciosRepository {
  findPage(query: ListEjerciciosQuery): Promise<EjerciciosPaginados>;
}
