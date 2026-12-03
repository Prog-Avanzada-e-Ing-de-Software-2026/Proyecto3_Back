import type { ObjetivoPlan } from '../../domain/entities/objetivo-plan.entity.js';
import type { ObjetivoPlanListadoResult } from '../results/objetivo-plan-listado.result.js';

export function toObjetivoPlanListado(
  objetivo: ObjetivoPlan,
): ObjetivoPlanListadoResult {
  return {
    id: objetivo.id,
    nombre: objetivo.nombre,
    descripcion: objetivo.descripcion,
  };
}
