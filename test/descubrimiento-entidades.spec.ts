import { MikroORM } from '@mikro-orm/postgresql';
import mikroOrmConfig from '../src/mikro-orm.config.js';

/**
 * MikroORM descubre clases por glob y además completa el grafo con los destinos
 * de relación: estas tres se descubren aunque el glob no las incluya, porque
 * `Plan`, `DiaDelPlan` y `EjercicioRealizado` las referencian. La suite HTTP no
 * distingue un cambio de nombre de archivo —el descubrimiento ocurre igual—,
 * así que esta prueba fija la metadata resultante después del renombre.
 */
describe('descubrimiento de entidades y value objects persistidos', () => {
  it('[mikro-orm] registra los value objects con tabla propia junto a las entidades', async () => {
    const orm = await MikroORM.init(mikroOrmConfig);

    try {
      const nombres = [...orm.getMetadata().getAll().values()].map((meta) => meta.className);

      expect(nombres).toEqual(
        expect.arrayContaining(['Serie', 'EjercicioPlanificado', 'PrescripcionSemanal']),
      );
    } finally {
      await orm.close(true);
    }
  });
});
