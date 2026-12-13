import { sumarDiasISO } from './fecha-iso.js';

/**
 * Rango de la semana calendario lunes–domingo inmediatamente siguiente a la
 * fecha de fin de un plan. La comparación por string ISO-8601 es válida porque
 * `YYYY-MM-DD` ordena igual que la fecha real.
 */
export function rangoSemanaProxima(fechaFin: string): {
  desde: string;
  hasta: string;
} {
  const [anio, mes, dia] = fechaFin.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  const desplazamientoHastaLunes = (fecha.getUTCDay() + 6) % 7;
  const desde = sumarDiasISO(fechaFin, 7 - desplazamientoHastaLunes);
  const hasta = sumarDiasISO(desde, 6);
  return { desde, hasta };
}
