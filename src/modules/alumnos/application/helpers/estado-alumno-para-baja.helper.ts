import type { Alumno } from '../../domain/entities/alumno.entity.js';
import { getEstadoPerfilParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';

export function getEstadoAlumnoParaBaja(alumno: Alumno) {
  return {
    ...getEstadoPerfilParaBaja(alumno),
    profesorAsignadoId: alumno.profesorAsignadoId,
  };
}

export type EstadoAlumnoParaBajaHelper = ReturnType<typeof getEstadoAlumnoParaBaja>;
