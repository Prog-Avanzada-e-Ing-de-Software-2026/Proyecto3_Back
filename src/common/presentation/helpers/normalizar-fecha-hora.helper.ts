/**
 * Formatos admitidos para un instante con zona explícita.
 *
 * `FORMATO_FECHA_HORA_ENTRADA` reconoce la fecha y la hora en formato básico o
 * extendido, con segundos opcionales y coma o punto como separador decimal.
 * `FORMATO_FECHA_HORA_NORMALIZADA` es la forma canónica que se valida después
 * de transformar: fecha extendida, segundos siempre presentes y offset con
 * dos puntos.
 */
const FORMATO_FECHA_HORA_ENTRADA =
  /^(?<anio>\d{4})(?<separadorFecha>-?)(?<mes>\d{2})\k<separadorFecha>(?<dia>\d{2})T(?<hora>\d{2})(?<separadorHora>:?)(?<minuto>\d{2})(?:\k<separadorHora>(?<segundo>\d{2})(?<fraccion>[.,]\d+)?)?(?<zona>Z|[+-]\d{2}(?::?\d{2})?)$/i;

export const FORMATO_FECHA_HORA_NORMALIZADA =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Lleva un instante ISO 8601 al formato extendido canónico.
 *
 * Los valores que no son texto o que no coinciden con el formato de entrada se
 * devuelven sin cambios, para que el validador del DTO los rechace: la
 * transformación no convierte una entrada inválida en un instante válido ni usa
 * el parser permisivo de `Date`.
 */
export function normalizarFechaHora(value: unknown): unknown {
  if (typeof value !== 'string') return value;

  const partes = FORMATO_FECHA_HORA_ENTRADA.exec(value)?.groups;
  if (!partes) return value;

  const { anio, mes, dia, hora, minuto, segundo, fraccion, zona } = partes;
  const offset = zona.replace(':', '');
  const zonaNormalizada =
    offset.toUpperCase() === 'Z'
      ? 'Z'
      : `${offset.slice(0, 3)}:${offset.slice(3) || '00'}`;
  return `${anio}-${mes}-${dia}T${hora}:${minuto}:${segundo ?? '00'}${fraccion?.replace(',', '.') ?? ''}${zonaNormalizada}`;
}
