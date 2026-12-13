/**
 * Desplaza una fecha ISO `YYYY-MM-DD` la cantidad de días indicada, sin hora ni
 * zona: opera sobre el calendario y devuelve otra fecha ISO.
 */
export function sumarDiasISO(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(anio, mes - 1, dia));
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}
