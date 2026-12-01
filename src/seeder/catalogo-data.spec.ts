import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  CATEGORIAS,
  MATERIALES,
  UNIDADES,
  OBJETIVOS_PLAN,
  EJERCICIOS,
} from './data/catalogo.js';

describe('datos iniciales del catálogo', () => {
  it('[seeder] contiene 30 ejercicios únicos y referencias completas en español', () => {
    expect(EJERCICIOS).toHaveLength(30);
    for (const datos of [
      CATEGORIAS,
      MATERIALES,
      UNIDADES,
      OBJETIVOS_PLAN,
      EJERCICIOS,
    ]) {
      expect(new Set(datos.map((dato) => dato.nombre.toLowerCase())).size).toBe(
        datos.length,
      );
    }
    expect(new Set(EJERCICIOS.map((dato) => dato.origenId)).size).toBe(30);
    expect(EJERCICIOS.find((dato) => dato.origenId === '1512')?.nombre).toBe(
      'Estiramiento de cuádriceps en cuadrupedia',
    );
    for (const ejercicio of EJERCICIOS) {
      expect(CATEGORIAS.map((dato) => dato.nombre)).toContain(
        ejercicio.categoria,
      );
      expect(UNIDADES.map((dato) => dato.nombre)).toContain(ejercicio.unidad);
      if (ejercicio.material !== null) {
        expect(MATERIALES.map((dato) => dato.nombre)).toContain(
          ejercicio.material,
        );
      }
      expect(ejercicio.nombre).not.toMatch(
        /barbell|dumbbell|push-up|pull-up|crunch|squat/i,
      );
      expect(ejercicio.descripcion.length).toBeGreaterThan(50);
    }
  });

  it('[RN-39] incluye la miniatura JPEG original de cada ejercicio, con integridad verificable', async () => {
    for (const ejercicio of EJERCICIOS) {
      const bytes = await readFile(
        new URL(`./data/images/${ejercicio.origenId}.jpg`, import.meta.url),
      );
      expect(bytes.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(
        ejercicio.sha256,
      );
    }
  });
});
