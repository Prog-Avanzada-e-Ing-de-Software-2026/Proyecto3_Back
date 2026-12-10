import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';

/**
 * Instantánea que sustentó la decisión de alta: identidad y actividad del
 * profesor, el único estado que el puerto compara bajo bloqueo.
 */
export function getEstadoProfesorParaAltaAlumno(profesor: Profesor) {
  return {
    id: profesor.id,
    activo: profesor.estaActivo(),
  };
}

export type EstadoProfesorParaAltaAlumno = ReturnType<
  typeof getEstadoProfesorParaAltaAlumno
>;
