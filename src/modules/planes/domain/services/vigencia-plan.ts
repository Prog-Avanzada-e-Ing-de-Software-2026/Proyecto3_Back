/**
 * Límites inclusivos del período en el que un plan está vigente para una fecha
 * (RN-08). El dominio define la regla; el repositorio la traduce a su consulta
 * en lugar de redefinirla.
 */
export interface LimitesDeVigencia {
  /** Un plan sigue vigente si su `fechaDesde` es menor o igual a este valor. */
  readonly fechaDesdeMaxima: string;
  /** Un plan sigue vigente si su `fechaHasta` es mayor o igual a este valor. */
  readonly fechaHastaMinima: string;
}

/**
 * Un plan está vigente cuando su período incluye la fecha en ambos extremos.
 * Ambos límites coinciden con `hoy` porque la inclusión es cerrada.
 */
export function calcularLimitesDeVigencia(hoy: string): LimitesDeVigencia {
  return { fechaDesdeMaxima: hoy, fechaHastaMinima: hoy };
}
