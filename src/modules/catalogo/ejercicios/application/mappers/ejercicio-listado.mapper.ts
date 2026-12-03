import type { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { EjercicioListadoResult } from '../results/ejercicio-listado.result.js';

export function toEjercicioListado(
  ejercicio: Ejercicio,
  foto: string | null,
): EjercicioListadoResult {
  return {
    id: ejercicio.id,
    nombre: ejercicio.nombre,
    categoria: ejercicio.categoria.nombre,
    material: ejercicio.material?.nombre ?? null,
    unidad: ejercicio.unidad.nombre,
    descripcion: ejercicio.descripcion,
    foto,
  };
}
