import { describe, expect, it } from 'vitest';
import { EntradaInvalidaException } from '../../../../common/presentation/validation/entrada-invalida.exception.js';
import { crearValidationPipe } from '../../../../common/presentation/validation/validation-pipe.js';
import { SeguimientoQueryDto } from './seguimiento-query.dto.js';

const METADATOS = { type: 'query' as const, metatype: SeguimientoQueryDto };

async function transformar(
  valor: Record<string, unknown>,
): Promise<SeguimientoQueryDto> {
  return (await crearValidationPipe().transform(valor, METADATOS)) as SeguimientoQueryDto;
}

async function rechazar(
  valor: Record<string, unknown>,
): Promise<EntradaInvalidaException> {
  const error: unknown = await crearValidationPipe()
    .transform(valor, METADATOS)
    .catch((causa: unknown) => causa);

  expect(error).toBeInstanceOf(EntradaInvalidaException);

  return error as EntradaInvalidaException;
}

describe('SeguimientoQueryDto', () => {
  it('sin dias aplica el valor por defecto 7', async () => {
    await expect(transformar({})).resolves.toEqual({ dias: 7 });
  });

  it('convierte el valor del query string a número', async () => {
    await expect(transformar({ dias: '14' })).resolves.toEqual({ dias: 14 });
  });

  it('acepta dias = 1', async () => {
    await expect(transformar({ dias: '1' })).resolves.toEqual({ dias: 1 });
  });

  it('rechaza dias = 0 con mensaje en español', async () => {
    const error = await rechazar({ dias: '0' });

    expect(error.errores).toEqual([
      { campo: 'dias', mensaje: 'Los días deben ser mayores o iguales a 1.' },
    ]);
  });

  it('rechaza dias = -1 con mensaje en español', async () => {
    const error = await rechazar({ dias: '-1' });

    expect(error.errores).toEqual([
      { campo: 'dias', mensaje: 'Los días deben ser mayores o iguales a 1.' },
    ]);
  });

  it('acepta dias = 365', async () => {
    await expect(transformar({ dias: '365' })).resolves.toEqual({ dias: 365 });
  });

  it('rechaza dias = 366 con mensaje en español', async () => {
    const error = await rechazar({ dias: '366' });

    expect(error.errores).toEqual([
      { campo: 'dias', mensaje: 'Los días deben ser menores o iguales a 365.' },
    ]);
  });

  it('rechaza dias no entero', async () => {
    const error = await rechazar({ dias: '2.5' });

    expect(error.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'dias' }),
      ]),
    );
  });
});
