import type {
  EntradaClasificacionSeguimiento,
  ResultadoClasificacionSeguimiento,
} from '../interfaces/clasificacion-seguimiento.interface.js';
import { rangoSemanaProxima } from './semana-proxima.js';

/**
 * Clasifica una entrada de seguimiento en un resultado de dominio o la descarta.
 *
 * Sin plan vigente → `sin_plan`. Con plan vigente que termina dentro de
 * `fechaLimite` → `por_terminar`, salvo que exista un plan posterior que
 * inicie en la semana próxima (RN-40). Fuera de rango → `null`.
 */
export function clasificarAlumnoSeguimiento(
  entrada: EntradaClasificacionSeguimiento,
  fechaLimite: string,
): ResultadoClasificacionSeguimiento | null {
  if (entrada.fechaFinVigente === null) {
    return { estado: 'sin_plan', fechaFin: null };
  }

  if (entrada.fechaFinVigente > fechaLimite) {
    return null;
  }

  if (entrada.fechaInicioSiguientePlan !== null) {
    const semana = rangoSemanaProxima(entrada.fechaFinVigente);
    if (
      entrada.fechaInicioSiguientePlan >= semana.desde &&
      entrada.fechaInicioSiguientePlan <= semana.hasta
    ) {
      return null;
    }
  }

  return {
    estado: 'por_terminar',
    fechaFin: entrada.fechaFinVigente,
  };
}
