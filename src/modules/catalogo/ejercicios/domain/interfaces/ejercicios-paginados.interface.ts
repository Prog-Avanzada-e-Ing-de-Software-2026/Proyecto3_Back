import type { Ejercicio } from '../entities/ejercicio.entity.js';

export interface EjerciciosPaginados {
  items: Ejercicio[];
  total: number;
}
