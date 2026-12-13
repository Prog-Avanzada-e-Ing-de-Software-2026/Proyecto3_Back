import type { FilaAlumnoSeguimiento } from '../../domain/interfaces/alumnos-seguimiento.interface.js';
import type { ResultadoClasificacionSeguimiento } from '../../domain/interfaces/clasificacion-seguimiento.interface.js';
import type { ItemAlumnoSeguimiento } from '../results/alumnos-seguimiento.result.js';

/** Proyecta una fila clasificada al item que devuelve la operación. */
export function toItemAlumnoSeguimiento(
  fila: FilaAlumnoSeguimiento,
  clasificacion: ResultadoClasificacionSeguimiento,
): ItemAlumnoSeguimiento {
  return {
    alumno: { id: fila.alumnoId, nombre: fila.alumnoNombre },
    estado: clasificacion.estado,
    fechaFin: clasificacion.fechaFin,
  };
}
