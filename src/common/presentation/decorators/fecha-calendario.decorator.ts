import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

/** Fecha de calendario sin hora ni zona. */
export const FORMATO_FECHA_CALENDARIO = /^\d{4}-\d{2}-\d{2}$/;

export interface OpcionesFechaCalendario {
  /** Mensaje cuando el valor no respeta `YYYY-MM-DD`. */
  mensajeFormato: string;
  /** Mensaje cuando la fecha no existe en el calendario. */
  mensajeInstante: string;
}

/**
 * Valida una fecha de calendario `YYYY-MM-DD`.
 *
 * Se mantiene como texto para no reintroducir zona horaria: las fechas de
 * nacimiento no son instantes. Los mensajes llegan por opciones porque el texto
 * visible al cliente es propio de cada campo.
 */
export function EsFechaCalendario({
  mensajeFormato,
  mensajeInstante,
}: OpcionesFechaCalendario): PropertyDecorator {
  return applyDecorators(
    Matches(FORMATO_FECHA_CALENDARIO, { message: mensajeFormato }),
    IsISO8601({ strict: true }, { message: mensajeInstante }),
  );
}
