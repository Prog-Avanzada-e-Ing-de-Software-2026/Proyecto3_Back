import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { PerfilAlumnoResult } from '../results/perfil-alumno.result.js';

export function toPerfilAlumno(alumno: Alumno): PerfilAlumnoResult {
  const {
    id,
    nombre,
    fechaNacimiento,
    numeroDocumento,
    numeroTelefono,
    fechaIngreso,
    observaciones,
    profesorAsignado,
  } = alumno;

  return {
    id,
    nombre,
    fechaNacimiento,
    numeroDocumento,
    numeroTelefono,
    fechaIngreso,
    observaciones,
    profesorAsignado:
      profesorAsignado === null
        ? null
        : { id: profesorAsignado.id, nombre: profesorAsignado.nombre },
  };
}
