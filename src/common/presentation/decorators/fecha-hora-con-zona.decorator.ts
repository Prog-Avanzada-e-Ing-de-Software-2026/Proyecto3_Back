import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsISO8601, Matches } from 'class-validator';
import { normalizarFechaHora } from '../helpers/normalizar-fecha-hora.helper.js';

export interface OpcionesFechaHoraConZona {
  /** Expresión que debe cumplir el valor sujeto a validación. */
  formato: RegExp;
  /** Mensaje cuando el valor no respeta `formato`. */
  mensajeFormato: string;
  /** Mensaje cuando el valor no representa un instante válido. */
  mensajeInstante: string;
  /**
   * Normaliza el valor al formato extendido antes de validarlo. Cuando se
   * omite, se valida el valor original sin transformación.
   */
  normalizar?: boolean;
}

/**
 * Declara un instante ISO 8601 que exige zona explícita.
 *
 * La composición asegura que el validador de calendario reciba el valor ya
 * transformado cuando `normalizar` está activo; el formato y los mensajes
 * quedan a cargo del campo porque la aceptación de formatos no es la misma en
 * todas las operaciones.
 */
export function EsFechaHoraConZona({
  formato,
  mensajeFormato,
  mensajeInstante,
  normalizar = false,
}: OpcionesFechaHoraConZona): PropertyDecorator {
  const validaciones: PropertyDecorator[] = [
    Matches(formato, { message: mensajeFormato }),
    IsISO8601(
      { strict: true, strictSeparator: true },
      { message: mensajeInstante },
    ),
  ];

  if (normalizar) {
    validaciones.unshift(Transform(({ value }) => normalizarFechaHora(value)));
  }

  return applyDecorators(...validaciones);
}
