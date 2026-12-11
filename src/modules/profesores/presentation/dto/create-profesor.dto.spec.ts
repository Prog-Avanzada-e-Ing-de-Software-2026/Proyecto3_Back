import { describe, expect, it } from 'vitest';
import { EntradaInvalidaException } from '../../../../common/presentation/validation/entrada-invalida.exception.js';
import type { DetalleValidacion } from '../../../../common/presentation/validation/detalle-validacion.interface.js';
import { crearValidationPipe } from '../../../../common/presentation/validation/validation-pipe.js';
import { CreateProfesorDto } from './create-profesor.dto.js';

/**
 * Contrato de presentación del alta de profesor. El objetivo es preservar las
 * diferencias vigentes con el alta de alumno —teléfono y formatos de
 * `fechaIngreso`—, no imponerle las validaciones de la otra operación.
 */
const METADATOS = { type: 'body' as const, metatype: CreateProfesorDto };

const DATOS_VALIDOS = {
  nombre: 'Ana Pérez',
  numeroDocumento: '00123456',
  numeroTelefono: '+54 9 11 1234 5678',
  fechaNacimiento: '1994-03-01',
  email: 'profesor@gym.com',
};

async function transformar(
  cuerpo: Record<string, unknown>,
): Promise<CreateProfesorDto> {
  return crearValidationPipe().transform(cuerpo, METADATOS);
}

async function detalleDeRechazo(
  cuerpo: Record<string, unknown>,
): Promise<DetalleValidacion[]> {
  const resultado = await transformar(cuerpo).catch((causa: unknown) => causa);

  expect(resultado).toBeInstanceOf(EntradaInvalidaException);
  return (resultado as EntradaInvalidaException).errores;
}

describe('CreateProfesorDto', () => {
  it('[PROF-ALTA-01] acepta los datos válidos y conserva el DNI como texto', async () => {
    const dto = await transformar({
      ...DATOS_VALIDOS,
      numeroDocumento: ' 00123456 ',
    });

    expect(dto.numeroDocumento).toBe(' 00123456 ');
    expect(dto.fechaIngreso).toBeUndefined();
  });

  it.each([
    ['extendida con zona', '2026-12-04T15:30:00-03:00'],
    ['con offset compacto', '2026-12-04T15:30:00-0300'],
    ['con fracción', '2026-12-04T15:30:00.500Z'],
    ['sin segundos', '2026-12-04T15:30Z'],
  ])(
    'acepta la fecha de ingreso %s sin transformarla',
    async (_nombre, entrada) => {
      const dto = await transformar({
        ...DATOS_VALIDOS,
        fechaIngreso: entrada,
      });

      expect(dto.fechaIngreso).toBe(entrada);
    },
  );

  it('[PROF-ALTA-07] no amplía el contrato al formato básico que acepta el alta de alumno', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaIngreso: '20261204T153000Z',
    });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'fechaIngreso' }),
      ]),
    );
  });

  it.each([
    ['nula', null],
    ['sin zona', '2026-12-04T15:30:00'],
    ['fecha inexistente', '2026-02-30T15:30:00-03:00'],
  ])('[PROF-ALTA-07] rechaza una fecha de ingreso %s', async (_nombre, fechaIngreso) => {
    const errores = await detalleDeRechazo({ ...DATOS_VALIDOS, fechaIngreso });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'fechaIngreso' }),
      ]),
    );
  });

  it('conserva los mensajes de fecha de ingreso', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaIngreso: '2026-12-04T15:30:00',
    });

    expect(errores).toEqual([
      {
        campo: 'fechaIngreso',
        mensaje: 'La fecha de ingreso debe incluir hora y zona.',
      },
    ]);
  });

  it('[PROF-ALTA-07] solo exige un teléfono no blanco y no recorta espacios', async () => {
    const dto = await transformar({
      ...DATOS_VALIDOS,
      numeroTelefono: ' +54 9 11 1234 5678 ',
    });
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      numeroTelefono: '   ',
    });

    expect(dto.numeroTelefono).toBe(' +54 9 11 1234 5678 ');
    expect(errores).toEqual([
      {
        campo: 'numeroTelefono',
        mensaje: 'El número de teléfono es obligatorio.',
      },
    ]);
  });

  it('[PROF-ALTA-07] rechaza una fecha de nacimiento con hora', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaNacimiento: '1994-03-01T00:00:00Z',
    });

    expect(errores).toEqual([
      {
        campo: 'fechaNacimiento',
        mensaje: 'La fecha de nacimiento debe tener el formato YYYY-MM-DD.',
      },
    ]);
  });

  it('[PROF-ALTA-07] rechaza un DNI numérico', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      numeroDocumento: 12345678,
    });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'numeroDocumento' }),
      ]),
    );
  });
});
