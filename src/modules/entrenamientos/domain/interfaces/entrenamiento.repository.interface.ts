import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { SerieRegistrada } from './serie-registrada.interface.js';
import type { Entrenamiento } from '../entities/entrenamiento.entity.js';
import type { EjercicioRealizado } from '../entities/ejercicio-realizado.entity.js';
import type { ListEntrenamientosQuery } from './list-entrenamientos-query.interface.js';

export const ENTRENAMIENTO_REPOSITORY = Symbol('IEntrenamientoRepository');

export interface IEntrenamientoRepository {
  findFechasEntrenamientos(alumnoId: number, periodo: Periodo): Promise<Date[]>;
  findSeriesEjercicio(
    alumnoId: number,
    ejercicioId: number,
    periodo?: Periodo,
  ): Promise<SerieRegistrada[]>;
  saveEntrenamiento(entrenamiento: Entrenamiento): Promise<void>;
  findHistorial(
    alumnoId: number,
    query: ListEntrenamientosQuery,
  ): Promise<{ items: Entrenamiento[]; total: number }>;
  findDetalle(entrenamientoId: number): Promise<Entrenamiento | null>;
  findUltimoEjercicioRealizado(
    alumnoId: number,
    ejercicioId: number,
  ): Promise<EjercicioRealizado | null>;

  /** Indica si el plan tiene al menos un entrenamiento asociado. */
  existsByPlan(planId: number): Promise<boolean>;
}
