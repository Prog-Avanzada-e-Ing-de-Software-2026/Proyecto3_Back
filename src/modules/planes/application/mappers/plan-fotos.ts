import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import type { Plan } from '../../domain/entities/plan.entity.js';

/**
 * Resuelve una sola vez la URL vigente de cada ejercicio del plan. Los mappers
 * reciben el mapa ya resuelto y no dependen del almacenamiento.
 */
export async function resolverFotosDelPlan(
  plan: Plan,
  fotoUrl: ResolveFotoUrl,
): Promise<Map<number, string | null>> {
  const ejercicios = [
    ...plan.movilidad.getItems(),
    ...plan.core.getItems(),
    ...plan.diasPlan
      .getItems()
      .flatMap((dia) => dia.ejercicios.getItems()),
  ];
  const porId = new Map(
    ejercicios.map((item) => [item.ejercicio.id, item.ejercicio]),
  );
  const entradas = await Promise.all(
    [...porId.values()].map(
      async (ejercicio) =>
        [ejercicio.id, await fotoUrl.execute(ejercicio.foto)] as const,
    ),
  );
  return new Map(entradas);
}
