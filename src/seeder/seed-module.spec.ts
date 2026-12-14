import { describe, expect, it } from 'vitest';
import { AppModule } from '../app.module.js';
import { ObjectStorageModule } from '../common/infrastructure/storage/object-storage.module.js';
import { getSeedModule } from './seed-module.js';

describe('composición del runner de seeds', () => {
  it.each([
    'catalogo-identidad',
    'usuario-inicial',
    'categorias-ejercicio',
    'materiales',
    'unidades',
    'objetivos-plan',
  ])('[seeder] %s conserva el módulo sin S3', async (nombre) => {
    expect(await getSeedModule(nombre)).toBe(AppModule);
    expect(Reflect.getMetadata('imports', AppModule)).not.toContain(
      ObjectStorageModule,
    );
  });

  it.each(['catalogo', 'ejercicios'])(
    '[seeder] %s compone el almacenamiento existente',
    async (nombre) => {
      const modulo = await getSeedModule(nombre);
      expect(Reflect.getMetadata('imports', modulo)).toEqual([
        AppModule,
        ObjectStorageModule,
      ]);
    },
  );
});
