import { applyDecorators } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';

/** Siete u ocho dígitos, con espacios exteriores opcionales. */
export const FORMATO_DNI = /^\s*[0-9]{7,8}\s*$/;

/**
 * Declara el número de documento como texto de siete u ocho dígitos.
 *
 * Conserva los ceros iniciales y los espacios exteriores: el DNI no se
 * convierte a número ni se recorta en esta capa.
 */
export function EsDni(): PropertyDecorator {
  return applyDecorators(
    IsString({ message: 'El número de documento debe ser un texto.' }),
    Matches(FORMATO_DNI, {
      message:
        'El DNI debe tener 7 u 8 dígitos sin puntos, guiones ni espacios entre ellos.',
    }),
  );
}
