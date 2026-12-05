import type { Plan } from '../../domain/entities/plan.entity.js';
import type { EjercicioPlanificado } from '../../domain/value-objects/ejercicio-planificado.vo.js';
import type {
  EjercicioDelPlanDetalladoResult,
  PlanDetalladoResult,
} from '../results/plan-detallado.result.js';

async function toEjercicios(
  items: readonly EjercicioPlanificado[],
  fotos: Map<number, string | null>,
): Promise<EjercicioDelPlanDetalladoResult[]> {
  return await Promise.all(
    items.map(async (item) => ({
      ejercicioId: item.ejercicio.id,
      nombre: item.ejercicio.nombre,
      orden: item.orden,
      foto: fotos.get(item.ejercicio.id) ?? null,
    })),
  );
}

/**
 * Proyecta el plan vigente al contrato de lectura, ordenando días, ejercicios y
 * semanas por su posición y firmando la foto de cada ejercicio.
 */
export async function toPlanDetallado(
  plan: Plan,
  fotos: Map<number, string | null>,
): Promise<PlanDetalladoResult> {
  const dias = plan.diasPlan
    .getItems()
    .slice()
    .sort((a, b) => a.orden - b.orden);
  const diasResult = await Promise.all(
    dias.map(async (dia) => ({
      orden: dia.orden,
      ejercicios: await toEjercicios(dia.ejercicios.getItems(), fotos),
    })),
  );
  const prescripciones = plan.prescripcionesSemanales
    .getItems()
    .slice()
    .sort((a, b) => a.nroSemana - b.nroSemana);

  return {
    id: plan.id,
    numeroPlan: plan.numeroPlan,
    fechaDesde: plan.fechaDesde,
    fechaHasta: plan.fechaHasta,
    fechaRegistro: plan.fechaRegistro.toISOString(),
    comentario: plan.comentario,
    alumno: { id: plan.alumno.id, nombre: plan.alumno.nombre },
    profesorId: plan.profesor.id,
    objetivo: { id: plan.objetivo.id, nombre: plan.objetivo.nombre },
    movilidad: await toEjercicios(plan.movilidad.getItems(), fotos),
    core: await toEjercicios(plan.core.getItems(), fotos),
    dias: diasResult,
    prescripcionesSemanales: prescripciones.map((prescripcion) => ({
      nroSemana: prescripcion.nroSemana,
      series: prescripcion.series,
      cantidadObjetivo: prescripcion.cantidadObjetivo,
      rir: prescripcion.rir,
      segundosDeDescanso: prescripcion.segundosDeDescanso,
    })),
  };
}
