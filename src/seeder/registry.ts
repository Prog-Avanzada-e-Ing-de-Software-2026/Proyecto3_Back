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
import { runProfesores, runAlumnos, runPersonas } from './personas.seed.js';
import { runPlanes } from './planes.seed.js';
import { runSeguimiento } from './seguimiento.seed.js';

/**
 * Identidad conserva sus casos de uso. Los seeds de catálogo y de personas ficticias
 * usan el ORM directamente como excepciones aprobadas.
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
  profesores: runProfesores,
  alumnos: runAlumnos,
  personas: runPersonas,
  planes: runPlanes,
  seguimiento: runSeguimiento,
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
