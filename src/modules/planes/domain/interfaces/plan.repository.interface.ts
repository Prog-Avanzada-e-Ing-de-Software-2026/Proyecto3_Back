import type { Plan } from '../entities/plan.entity.js';
import type { FilaAlumnoSeguimiento } from './alumnos-seguimiento.interface.js';
import type { HijosDelPlanRemovidos } from './plan-edicion.interface.js';
import type {
  ListPlanesQuery,
  PlanesListados,
} from './list-planes.query.interface.js';

export interface IPlanRepository {
  /**
   * Persiste el agregado completo en una transacción: asigna el número de plan
   * del alumno y rechaza un período solapado, de forma segura ante altas
   * concurrentes.
   */
  registrar(plan: Plan): Promise<Plan>;

  /** Persiste el estado actual del agregado en una transacción. */
  save(plan: Plan): Promise<void>;

  /**
   * Persiste una edición del plan y elimina los hijos que quedaron fuera del
   * agregado, en una transacción y con el solapamiento excluyendo el propio plan.
   */
  actualizar(plan: Plan, removidos: HijosDelPlanRemovidos): Promise<Plan>;

  /**
   * Devuelve el plan no dado de baja del alumno cuyas fechas incluyen `hoy`
   * (formato `YYYY-MM-DD`), con sus bloques y prescripciones cargados.
   */
  findVigenteByAlumno(alumnoId: number, hoy: string): Promise<Plan | null>;

  /** Devuelve el plan con sus bloques, días y prescripciones, o `null` si no existe o está dado de baja. */
  findById(planId: number): Promise<Plan | null>;

  /** Devuelve la página de planes del actor y el total filtrado. */
  listar(query: ListPlanesQuery): Promise<PlanesListados>;

  /**
   * Devuelve el seguimiento de los alumnos activos asignados al profesor: el fin
   * de su plan vigente en `hoy` y el inicio de su próximo plan futuro.
   */
  buscarSeguimiento(
    profesorId: number,
    hoy: string,
  ): Promise<FilaAlumnoSeguimiento[]>;
}
