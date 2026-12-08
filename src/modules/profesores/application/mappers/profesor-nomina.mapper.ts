import type { ProfesorNominaData } from '../../domain/interfaces/profesor-nomina.js';
import type { ProfesorNominaResult } from '../results/profesor-nomina.result.js';

export function toProfesorNomina(
  data: ProfesorNominaData,
): ProfesorNominaResult {
  return {
    id: data.id,
    nombre: data.nombre,
    numeroDocumento: data.numeroDocumento,
    numeroTelefono: data.numeroTelefono,
    fechaNacimiento: data.fechaNacimiento,
    email: data.email,
    cantidadAlumnos: data.cantidadAlumnos,
    estado: data.activo ? 'activo' : 'baja',
  };
}
