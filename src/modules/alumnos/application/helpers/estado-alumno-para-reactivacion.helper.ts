import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { EstadoCuentaParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import { getEstadoAlumnoParaBaja } from './estado-alumno-para-baja.helper.js';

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

export type EstadoAlumnoParaReactivacionHelper = ReturnType<
  typeof getEstadoAlumnoParaReactivacion
>;

export type EstadoReactivacionAlumno = {
  alumno: EstadoAlumnoParaReactivacionHelper;
  usuario: EstadoCuentaParaBaja;
};
