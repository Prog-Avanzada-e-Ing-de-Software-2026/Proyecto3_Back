import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import type { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import type { FindObjetivoPlanByIdUseCase } from '../../../catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';

export interface ReferenciasDelPlan {
  objetivo: ObjetivoPlan;
  resolverEjercicio: (id: number) => Ejercicio;
}

/**
 * Resuelve el objetivo y los ejercicios de una operación de plan a través de los
 * casos de uso dueños del catálogo. Compartido por alta y edición.
 */
export async function resolverReferenciasDelPlan(
  objetivoId: number,
  movilidad: readonly number[],
  core: readonly number[],
  dias: readonly { fuerza: readonly number[] }[],
  findObjetivo: FindObjetivoPlanByIdUseCase,
  findEjercicios: FindEjerciciosByIdsUseCase,
): Promise<ReferenciasDelPlan> {
  const objetivo = await findObjetivo.execute(objetivoId);
  if (objetivo === null) {
    throw new ErrorSemantico(
      'entrada_invalida',
      'OBJETIVO_NO_DISPONIBLE',
      'El objetivo indicado no está disponible.',
    );
  }

  const idsEjercicios = [
    ...new Set([
      ...movilidad,
      ...core,
      ...dias.flatMap((dia) => dia.fuerza),
    ]),
  ];
  const ejercicios = await findEjercicios.execute(idsEjercicios);
  const porId = new Map(
    ejercicios.map((ejercicio) => [ejercicio.id, ejercicio]),
  );
  const resolverEjercicio = (id: number) => {
    const ejercicio = porId.get(id);
    if (ejercicio === undefined) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'EJERCICIO_NO_DISPONIBLE',
        'Uno o más ejercicios indicados no están disponibles.',
      );
    }
    return ejercicio;
  };

  return { objetivo, resolverEjercicio };
}
