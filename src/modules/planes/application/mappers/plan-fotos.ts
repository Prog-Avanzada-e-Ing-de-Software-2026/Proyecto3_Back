import { ObjectStorageError } from '../../../../common/application/storage/object-storage.error.js';
import type { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import type { Plan } from '../../domain/entities/plan.entity.js';

interface ResolverFotosOptions {
  tolerateStorageFailures?: boolean;
}

/**
 * Resuelve una sola vez la URL vigente de cada ejercicio del plan. Los mappers
 * reciben el mapa ya resuelto y no dependen del almacenamiento. La tolerancia
 * opcional degrada a null solo los fallos de almacenamiento individuales.
 */
export async function resolverFotosDelPlan(
  plan: Plan,
  fotoUrl: ResolveFotoUrl,
  options: ResolverFotosOptions = {},
): Promise<Map<number, string | null>> {
  const ejercicios = [
    ...plan.movilidad.getItems(),
    ...plan.core.getItems(),
    ...plan.diasPlan.getItems().flatMap((dia) => dia.ejercicios.getItems()),
  ];
  const porId = new Map(
    ejercicios.map((item) => [item.ejercicio.id, item.ejercicio]),
  );
  const ejerciciosUnicos = [...porId.values()];
  const pendientes = ejerciciosUnicos.map(
    async (ejercicio) =>
      [ejercicio.id, await fotoUrl.execute(ejercicio.foto)] as const,
  );

  if (options.tolerateStorageFailures !== true) {
    return new Map(await Promise.all(pendientes));
  }

  const entradas = await Promise.allSettled(pendientes);
  return new Map(
    entradas.map((entrada, indice) => {
      if (entrada.status === 'fulfilled') return entrada.value;
      if (entrada.reason instanceof ObjectStorageError) {
        return [ejerciciosUnicos[indice].id, null] as const;
      }
      throw entrada.reason;
    }),
  );
}
