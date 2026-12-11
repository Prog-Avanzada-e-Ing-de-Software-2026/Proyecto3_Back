import type { PeriodoEntrenamientos } from './periodo-entrenamientos.interface.js';
import type { SerieEntrenamiento } from './serie-entrenamiento.interface.js';
import type { Entrenamiento } from '../entities/entrenamiento.entity.js';
import type { EjercicioRealizado } from '../entities/ejercicio-realizado.entity.js';
import type { ListEntrenamientosQuery } from './list-entrenamientos-query.interface.js';

export const ENTRENAMIENTO_REPOSITORY = Symbol('IEntrenamientoRepository');

export interface IEntrenamientoRepository {
  findFechasEntrenamientos(
    alumnoId: number,
    periodo: PeriodoEntrenamientos,
  ): Promise<Date[]>;
  findSeriesEjercicio(
    alumnoId: number,
    ejercicioId: number,
    periodo?: PeriodoEntrenamientos,
  ): Promise<SerieEntrenamiento[]>;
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
}
