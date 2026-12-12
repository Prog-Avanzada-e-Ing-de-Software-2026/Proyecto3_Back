import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';

export function getEstadoAlumnoParaAsignacion(
  alumno: Alumno,
  profesorDestino: Profesor,
) {
  return {
    alumno: {
      id: alumno.id,
      activo: alumno.estaActivo(),
      profesorAsignadoId: alumno.profesorAsignadoId,
    },
    profesor: {
      id: profesorDestino.id,
      activo: profesorDestino.estaActivo(),
    },
  };
}

export type EstadoAlumnoParaAsignacion = ReturnType<
  typeof getEstadoAlumnoParaAsignacion
>;
