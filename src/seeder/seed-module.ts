import { AppModule } from '../app.module.js';

export async function getSeedModule(name: string) {
  if (name === 'ejercicios' || name === 'catalogo') {
    const { CatalogoSeedModule } = await import('./catalogo-seed.module.js');
    return CatalogoSeedModule;
  }
  return AppModule;
}
