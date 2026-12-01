import type { INestApplicationContext } from '@nestjs/common';
import { runCatalogoIdentidad } from './catalogo-identidad.seed.js';
import { runUsuarioInicial } from './usuario-inicial.seed.js';
import {
  runCategoriasEjercicio,
  runMateriales,
  runUnidades,
  runObjetivosPlan,
  runEjercicios,
  runCatalogo,
} from './catalogo.seed.js';

/**
 * Identidad conserva sus casos de uso. La carga inicial de catálogo usa el ORM
 * directamente como excepción aprobada; no cambia los flujos de la aplicación.
 */
export type SeedRunner = (app: INestApplicationContext) => Promise<void>;

/** Seeds disponibles, indexados por el nombre que recibe `yarn db:seed <nombre>`. */
export const SEEDERS: Readonly<Record<string, SeedRunner>> = {
  'catalogo-identidad': runCatalogoIdentidad,
  'usuario-inicial': runUsuarioInicial,
  'categorias-ejercicio': runCategoriasEjercicio,
  materiales: runMateriales,
  unidades: runUnidades,
  'objetivos-plan': runObjetivosPlan,
  ejercicios: runEjercicios,
  catalogo: runCatalogo,
};

export class UnknownSeedError extends Error {
  constructor(
    readonly seedName: string,
    readonly availableSeeds: string[],
  ) {
    super(
      availableSeeds.length === 0
        ? `No hay seeds registrados; "${seedName}" no existe.`
        : `El seed "${seedName}" no existe. Disponibles: ${availableSeeds.join(', ')}.`,
    );
    this.name = 'UnknownSeedError';
  }
}

export async function runSeed(
  name: string,
  app: INestApplicationContext,
  seeders: Readonly<Record<string, SeedRunner>> = SEEDERS,
): Promise<void> {
  const runner = seeders[name];

  if (runner === undefined) {
    throw new UnknownSeedError(name, Object.keys(seeders).sort());
  }

  await runner(app);
}
