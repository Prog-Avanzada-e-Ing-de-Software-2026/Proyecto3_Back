import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { AlumnoAsignadoResult } from '../results/alumno-asignado.result.js';

export function toAlumnoAsignado(alumno: Alumno): AlumnoAsignadoResult {
  return {
    id: alumno.id,
    nombre: alumno.nombre,
    observaciones: alumno.observaciones,
    activo: alumno.estaActivo(),
  };
}
