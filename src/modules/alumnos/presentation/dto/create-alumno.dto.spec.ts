import { describe, expect, it } from 'vitest';
import { EntradaInvalidaException } from '../../../../common/presentation/validation/entrada-invalida.exception.js';
import type { DetalleValidacion } from '../../../../common/presentation/validation/detalle-validacion.interface.js';
import { crearValidationPipe } from '../../../../common/presentation/validation/validation-pipe.js';
import { CreateAlumnoDto } from './create-alumno.dto.js';

/**
 * Contrato de presentación del alta de alumno: la transformación y la
 * validación se ejercitan con el mismo pipe que usa la aplicación, sin pasar
 * por HTTP ni por PostgreSQL.
 */
const METADATOS = { type: 'body' as const, metatype: CreateAlumnoDto };

const DATOS_VALIDOS = {
  nombre: 'Ana Pérez',
  numeroDocumento: '00123456',
  numeroTelefono: '+54 9 353 4123456',
  fechaNacimiento: '1994-03-01',
  email: 'alumno@gym.com',
  profesorId: 3,
};

async function transformar(
  cuerpo: Record<string, unknown>,
): Promise<CreateAlumnoDto> {
  return crearValidationPipe().transform(cuerpo, METADATOS);
}

async function detalleDeRechazo(
  cuerpo: Record<string, unknown>,
): Promise<DetalleValidacion[]> {
  const resultado = await transformar(cuerpo).catch((causa: unknown) => causa);

  expect(resultado).toBeInstanceOf(EntradaInvalidaException);
  return (resultado as EntradaInvalidaException).errores;
}

describe('CreateAlumnoDto', () => {
  it('[ALUM-ALTA-01] [HU-16] acepta los datos válidos y conserva el DNI como texto', async () => {
    const dto = await transformar({
      ...DATOS_VALIDOS,
      numeroDocumento: ' 00123456 ',
    });

    expect(dto.numeroDocumento).toBe(' 00123456 ');
    expect(dto.fechaIngreso).toBeUndefined();
  });

  it('normaliza el formato básico y el extendido al mismo instante', async () => {
    const extendida = await transformar({
      ...DATOS_VALIDOS,
      fechaIngreso: '2026-12-09T18:00:00Z',
    });
    const basica = await transformar({
      ...DATOS_VALIDOS,
      fechaIngreso: '20261209T180000Z',
    });

    expect(extendida.fechaIngreso).toBe('2026-12-09T18:00:00Z');
    expect(basica.fechaIngreso).toBe(extendida.fechaIngreso);
  });

  it.each([
    [
      'offset negativo compacto',
      '2026-12-09T15:00:00-0300',
      '2026-12-09T15:00:00-03:00',
    ],
    [
      'offset sin minutos',
      '2026-12-09T18:00:00+05',
      '2026-12-09T18:00:00+05:00',
    ],
    ['sin segundos', '2026-12-09T18:00Z', '2026-12-09T18:00:00Z'],
    [
      'fracción con coma',
      '2026-12-09T18:00:00,125Z',
      '2026-12-09T18:00:00.125Z',
    ],
  ])('[ALUM-ALTA-03] acepta el formato %s', async (_nombre, entrada, esperado) => {
    const dto = await transformar({ ...DATOS_VALIDOS, fechaIngreso: entrada });

    expect(dto.fechaIngreso).toBe(esperado);
  });

  it('[ALUM-ALTA-03] [HU-16] omite la fecha de ingreso cuando no se envía', async () => {
    const dto = await transformar(DATOS_VALIDOS);

    expect(dto.fechaIngreso).toBeUndefined();
  });

  it.each([
    ['nula', null],
    ['sin zona', '2026-12-04T15:30:00'],
    ['fecha inexistente', '2026-02-30T15:30:00-03:00'],
    ['hora fuera de rango', '2026-12-04T25:30:00-03:00'],
    ['tipo inválido', 20261204],
  ])('[ALUM-ALTA-05] rechaza una fecha de ingreso %s', async (_nombre, fechaIngreso) => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaIngreso,
    });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'fechaIngreso' }),
      ]),
    );
  });

  it('conserva el mensaje del formato de fecha de ingreso', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaIngreso: '2026-12-04T15:30:00',
    });

    expect(errores).toEqual([
      {
        campo: 'fechaIngreso',
        mensaje:
          'La fecha de ingreso debe incluir fecha completa, hora y zona.',
      },
    ]);
  });

  it.each([
    ['numérico', 12345678],
    ['con separadores interiores', '12.345.678'],
    ['con menos de 7 dígitos', '123456'],
    ['con más de 8 dígitos', '123456789'],
  ])('[ALUM-ALTA-05] rechaza el DNI %s', async (_nombre, numeroDocumento) => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      numeroDocumento,
    });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'numeroDocumento' }),
      ]),
    );
  });

  it('conserva el mensaje del DNI', async () => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      numeroDocumento: '12.345.678',
    });

    expect(errores).toEqual([
      {
        campo: 'numeroDocumento',
        mensaje:
          'El DNI debe tener 7 u 8 dígitos sin puntos, guiones ni espacios entre ellos.',
      },
    ]);
  });

  it.each([
    ['con hora', '1994-03-01T00:00:00Z'],
    ['inexistente', '1994-02-30'],
  ])('[ALUM-ALTA-05] rechaza una fecha de nacimiento %s', async (_nombre, fechaNacimiento) => {
    const errores = await detalleDeRechazo({
      ...DATOS_VALIDOS,
      fechaNacimiento,
    });

    expect(errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'fechaNacimiento' }),
      ]),
    );
  });

  it('[ALUM-ALTA-05] rechaza un nombre compuesto solo por espacios', async () => {
    const errores = await detalleDeRechazo({ ...DATOS_VALIDOS, nombre: '   ' });

    expect(errores).toEqual([
      { campo: 'nombre', mensaje: 'El nombre es obligatorio.' },
    ]);
  });

  it('[ALUM-ALTA-01] recorta los espacios exteriores del email', async () => {
    const dto = await transformar({
      ...DATOS_VALIDOS,
      email: '  alumno@gym.com  ',
    });

    expect(dto.email).toBe('alumno@gym.com');
  });
});
