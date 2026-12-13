import type { AlumnoNominaData } from '../../domain/interfaces/alumno-nomina-data.interface.js';
import type { AlumnoNominaResult } from '../results/alumno-nomina.result.js';

export function toAlumnoNomina(data: AlumnoNominaData): AlumnoNominaResult {
  return {
    id: data.id,
    nombre: data.nombre,
    numeroDocumento: data.numeroDocumento,
    numeroTelefono: data.numeroTelefono,
    fechaNacimiento: data.fechaNacimiento,
    fechaIngreso: new Date(data.fechaIngreso),
    observaciones: data.observaciones,
    email: data.email,
    activo: data.activo,
    profesorAsignado:
      data.profesorId === null
        ? null
        : { id: data.profesorId, nombre: data.profesorNombre },
  };
}
