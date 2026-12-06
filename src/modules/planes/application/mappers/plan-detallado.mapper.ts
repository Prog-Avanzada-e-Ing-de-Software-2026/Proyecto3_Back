import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { EjercicioPlanificado } from '../../domain/value-objects/ejercicio-planificado.vo.js';
import type {
  EjercicioDelPlanDetalladoResult,
  PlanDetalladoResult,
} from '../results/plan-detallado.result.js';

function toEjercicios(
  items: readonly EjercicioPlanificado[],
  fotos: Map<number, string | null>,
): EjercicioDelPlanDetalladoResult[] {
  return items.map((item) => ({
    ejercicioId: item.ejercicio.id,
    nombre: item.ejercicio.nombre,
    orden: item.orden,
    foto: fotos.get(item.ejercicio.id) ?? null,
  }));
}

/**
 * Proyecta el plan al contrato de lectura, ordenando días, ejercicios y semanas
 * por su posición. Las fotos ya vienen resueltas por el caso de uso.
 */
export function toPlanDetallado(
  plan: Plan,
  fotos: Map<number, string | null>,
): PlanDetalladoResult {
  const dias = plan.diasPlan
    .getItems()
    .slice()
    .sort((a, b) => a.orden - b.orden);
  const prescripciones = plan.prescripcionesSemanales
    .getItems()
    .slice()
    .sort((a, b) => a.nroSemana - b.nroSemana);

  return {
    id: plan.id,
    numeroPlan: plan.numeroPlan,
    fechaDesde: plan.fechaDesde,
    fechaHasta: plan.fechaHasta,
    situacion: plan.situacion(fechaHoyArgentina()),
    fechaRegistro: plan.fechaRegistro.toISOString(),
    comentario: plan.comentario,
    alumno: { id: plan.alumno.id, nombre: plan.alumno.nombre },
    profesorId: plan.profesor.id,
    objetivo: { id: plan.objetivo.id, nombre: plan.objetivo.nombre },
    movilidad: toEjercicios(plan.movilidad.getItems(), fotos),
    core: toEjercicios(plan.core.getItems(), fotos),
    dias: dias.map((dia) => ({
      orden: dia.orden,
      ejercicios: toEjercicios(dia.ejercicios.getItems(), fotos),
    })),
    prescripcionesSemanales: prescripciones.map((prescripcion) => ({
      nroSemana: prescripcion.nroSemana,
      series: prescripcion.series,
      cantidadObjetivo: prescripcion.cantidadObjetivo,
      rir: prescripcion.rir,
      segundosDeDescanso: prescripcion.segundosDeDescanso,
    })),
  };
}
