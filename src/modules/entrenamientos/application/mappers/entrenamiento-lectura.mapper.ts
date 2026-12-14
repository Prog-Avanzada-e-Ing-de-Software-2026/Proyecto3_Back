import type { Serie } from '../../domain/value-objects/serie.vo.js';
import type { Entrenamiento } from '../../domain/entities/entrenamiento.entity.js';
import type { EjercicioRealizado } from '../../domain/entities/ejercicio-realizado.entity.js';
import type {
  EntrenamientoDetalleResult,
  EjercicioRealizadoResult,
  SerieRealizadaResult,
} from '../results/entrenamiento-detalle.result.js';
import type { EntrenamientoResumenResult } from '../results/entrenamiento-resumen.result.js';
import type { UltimaCargaResult } from '../results/ultima-carga.result.js';

function toSerie(serie: Serie): SerieRealizadaResult {
  return { cantidad: serie.cantidad, peso: serie.peso };
}

export function toEntrenamientoResumen(
  entrenamiento: Entrenamiento,
): EntrenamientoResumenResult {
  return {
    id: entrenamiento.id,
    fecha: entrenamiento.fecha,
    plan: {
      id: entrenamiento.plan.id,
      numeroPlan: entrenamiento.plan.numeroPlan,
    },
  };
}

export function toEjercicioRealizado(
  realizado: EjercicioRealizado,
  foto: string | null,
): EjercicioRealizadoResult {
  return {
    nombre: realizado.ejercicio.nombre,
    categoria: realizado.ejercicio.categoria.nombre,
    series: realizado.series.getItems().map(toSerie),
    foto,
  };
}

export function toEntrenamientoDetalle(
  entrenamiento: Entrenamiento,
  ejercicios: EjercicioRealizadoResult[],
): EntrenamientoDetalleResult {
  return {
    ...toEntrenamientoResumen(entrenamiento),
    comentario: entrenamiento.comentario,
    ejercicios,
  };
}

export function toUltimaCarga(
  realizado: EjercicioRealizado,
): UltimaCargaResult {
  return {
    fecha: realizado.entrenamiento.fecha,
    series: realizado.series.getItems().map(toSerie),
  };
}
