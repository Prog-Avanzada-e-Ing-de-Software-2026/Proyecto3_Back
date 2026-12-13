import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';

/**
 * Datos de construcción de un `Plan`.
 *
 * Es el contrato de entrada de `PlanFactory.crear`: no valida nada por sí mismo y las
 * invariantes las aplica la raíz del agregado. La auditoría del alta la completa
 * el caso de uso a través de `actorId` y `ahora`.
 */
export interface CrearPlanInput {
  alumno: Alumno;
  profesor: Profesor;
  objetivo: ObjetivoPlan;
  fechaDesde: string;
  cantidadSemanas: number;
  comentario?: string | null;
  movilidad: Ejercicio[];
  core: Ejercicio[];
  dias: { fuerza: Ejercicio[] }[];
  prescripcionesSemanales: CrearPrescripcionSemanal[];
  actorId: number;
  ahora: Date;
}

export interface CrearPrescripcionSemanal {
  series: number;
  cantidadObjetivo: number;
  rir: number;
  segundosDeDescanso: number;
}

/**
 * Datos de edición de un `Plan`. Conserva la identidad del agregado: no incluye
 * alumno ni número de plan, que la HU 6 prohíbe cambiar.
 */
export interface ActualizarPlanInput {
  objetivo: ObjetivoPlan;
  fechaDesde: string;
  cantidadSemanas: number;
  comentario?: string | null;
  movilidad: Ejercicio[];
  core: Ejercicio[];
  dias: ActualizarDiaDelPlan[];
  prescripcionesSemanales: CrearPrescripcionSemanal[];
  /** Fecha de negocio (`YYYY-MM-DD`) que decide si el plan está finalizado. */
  fechaDeNegocio: string;
  actorId: number;
  /** Instante real de la edición para la auditoría de los hijos nuevos. */
  instanteDeEdicion: Date;
}

/**
 * Un día del plan en la edición. El `id` identifica un día existente para
 * conservar su identidad al reordenar; omitirlo significa crear un día nuevo.
 */
export interface ActualizarDiaDelPlan {
  id?: number;
  fuerza: Ejercicio[];
}
