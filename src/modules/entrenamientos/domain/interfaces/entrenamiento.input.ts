import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { Plan } from '../../../planes/domain/entities/plan.entity.js';

export interface SerieInput {
  readonly cantidad: number;
  readonly peso?: number | null;
}

export interface EjercicioRealizadoInput {
  readonly ejercicio: Ejercicio;
  readonly series: readonly SerieInput[];
}

export interface EntrenamientoInput {
  readonly alumno: Alumno;
  readonly plan: Plan | null;
  readonly ejercicios: readonly EjercicioRealizadoInput[];
  readonly comentario?: string;
}
