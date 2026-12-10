import type { Alumno } from '../entities/alumno.entity.js';
import type { EstadoCuentaParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import { getEstadoAlumnoParaBaja } from './estado-alumno-para-baja.js';

export function getEstadoAlumnoParaReactivacion(alumno: Alumno) {
  const profesor = alumno.profesorAsignado;

  return {
    perfil: getEstadoAlumnoParaBaja(alumno),
    profesor:
      profesor === null
        ? null
        : { id: profesor.id, activo: profesor.estaActivo() },
  };
}

export type EstadoAlumnoParaReactivacion = ReturnType<
  typeof getEstadoAlumnoParaReactivacion
>;

export type EstadoReactivacionAlumno = {
  alumno: EstadoAlumnoParaReactivacion;
  usuario: EstadoCuentaParaBaja;
};
