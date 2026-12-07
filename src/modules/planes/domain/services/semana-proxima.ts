/**
 * Rango de la semana calendario lunes–domingo inmediatamente siguiente a la
 * fecha de fin de un plan. La comparación por string ISO-8601 es válida porque
 * `YYYY-MM-DD` ordena igual que la fecha real.
 */
export function inicioSemanaProxima(fechaFin: string): {
  desde: string;
  hasta: string;
} {
  const [a, m, d] = fechaFin.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  const lunes = (f.getUTCDay() + 6) % 7;
  f.setUTCDate(f.getUTCDate() - lunes + 7);
  const desde = f.toISOString().slice(0, 10);
  f.setUTCDate(f.getUTCDate() + 6);
  const hasta = f.toISOString().slice(0, 10);
  return { desde, hasta };
}
