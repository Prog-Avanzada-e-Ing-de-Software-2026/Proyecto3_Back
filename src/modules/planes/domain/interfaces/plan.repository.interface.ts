import type { Plan } from '../entities/plan.entity.js';

export interface IPlanRepository {
  /**
   * Persiste el agregado completo en una transacción: asigna el número de plan
   * del alumno y rechaza un período solapado, de forma segura ante altas
   * concurrentes.
   */
  registrar(plan: Plan): Promise<Plan>;
}
