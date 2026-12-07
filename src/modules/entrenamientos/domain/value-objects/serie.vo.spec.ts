import { describe, expect, it } from 'vitest';
import { EjercicioRealizado } from '../entities/ejercicio-realizado.entity.js';
import { Serie } from './serie.vo.js';

describe('Serie', () => {
  it.each([0, -1, 1.5, Infinity, NaN])(
    '[ENTR-REG-12] [RN-22] rechaza la cantidad %s',
    (cantidad) => {
      expect(() => Serie.crear(new EjercicioRealizado(), { cantidad })).toThrow(
        expect.objectContaining({ codigo: 'CANTIDAD_SERIE_INVALIDA' }),
      );
    },
  );

  it.each([-0.01, Infinity, NaN])(
    '[ENTR-REG-12] [RN-22] rechaza el peso %s',
    (peso) => {
      expect(() =>
        Serie.crear(new EjercicioRealizado(), { cantidad: 1, peso }),
      ).toThrow(expect.objectContaining({ codigo: 'PESO_SERIE_INVALIDO' }));
    },
  );

  it.each([undefined, null, 0, 0.29, 9999.99])(
    '[ENTR-REG-11] [RN-22] admite el peso %s y conserva la cantidad',
    (peso) => {
      const input =
        peso === undefined ? { cantidad: 1 } : { cantidad: 1, peso };
      const serie = Serie.crear(new EjercicioRealizado(), input);

      expect(serie).toMatchObject({ cantidad: 1, peso: peso ?? null });
    },
  );

  it('aplica las reglas de dominio sin imponer el rango ni la precisión del esquema', () => {
    const datos = { cantidad: 2_147_483_648, peso: 10_000.001 };

    expect(Serie.crear(new EjercicioRealizado(), datos)).toMatchObject(datos);
  });
});
