const ZONA_ARGENTINA = 'America/Argentina/Buenos_Aires';

/**
 * Fecha de calendario actual en `America/Argentina/Buenos_Aires`.
 *
 * Se calcula con la zona del dominio y no con la del servidor: un plan vigente
 * no depende de dónde corra la aplicación. Devuelve `YYYY-MM-DD`, el mismo
 * formato de las columnas `date` del plan.
 */
export function fechaHoyArgentina(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_ARGENTINA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}
