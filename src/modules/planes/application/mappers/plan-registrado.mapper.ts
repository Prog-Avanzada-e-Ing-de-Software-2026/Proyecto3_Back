import type { Plan } from '../../domain/entities/plan.entity.js';
import type { EjercicioPlanificado } from '../../domain/value-objects/ejercicio-planificado.vo.js';
import type {
  EjercicioDelPlanResult,
  PlanRegistradoResult,
} from '../results/plan-registrado.result.js';

async function toEjerciciosDelPlan(
  items: readonly EjercicioPlanificado[],
  fotos: Map<number, string | null>,
): Promise<EjercicioDelPlanResult[]> {
  return await Promise.all(
    items.map(async (item) => ({
      id: item.ejercicio.id,
      nombre: item.ejercicio.nombre,
      orden: item.orden,
      foto: fotos.get(item.ejercicio.id) ?? null,
    })),
  );
}

/**
 * Proyecta el agregado recién registrado al contrato de respuesta. Las fotos ya
 * vienen resueltas por el caso de uso.
 */
export async function toPlanRegistrado(
  plan: Plan,
  fotos: Map<number, string | null>,
): Promise<PlanRegistradoResult> {
  const dias = plan.diasPlan
    .getItems()
    .slice()
    .sort((a, b) => a.orden - b.orden);
  const diasResult = await Promise.all(
    dias.map(async (dia) => ({
      orden: dia.orden,
      fuerza: await toEjerciciosDelPlan(dia.ejercicios.getItems(), fotos),
    })),
  );
  const prescripciones = plan.prescripcionesSemanales
    .getItems()
    .slice()
    .sort((a, b) => a.nroSemana - b.nroSemana);

  return {
    id: plan.id,
    numeroPlan: plan.numeroPlan,
    fechaRegistro: plan.fechaRegistro,
    fechaDesde: plan.fechaDesde,
    fechaHasta: plan.fechaHasta,
    comentario: plan.comentario,
    cantidadSemanas: prescripciones.length,
    alumno: { id: plan.alumno.id, nombre: plan.alumno.nombre },
    profesor: { id: plan.profesor.id, nombre: plan.profesor.nombre },
    objetivo: { id: plan.objetivo.id, nombre: plan.objetivo.nombre },
    movilidad: await toEjerciciosDelPlan(plan.movilidad.getItems(), fotos),
    core: await toEjerciciosDelPlan(plan.core.getItems(), fotos),
    dias: diasResult,
    prescripcionesSemanales: prescripciones.map((prescripcion) => ({
      nroSemana: prescripcion.nroSemana,
      series: prescripcion.series,
      cantidadObjetivo: prescripcion.cantidadObjetivo,
      rir: prescripcion.rir ?? 0,
      segundosDeDescanso: prescripcion.segundosDeDescanso ?? 0,
    })),
  };
}
