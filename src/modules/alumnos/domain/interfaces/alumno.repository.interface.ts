import type { Alumno } from '../entities/alumno.entity.js';

export interface IAlumnoRepository {
  findById(alumnoId: number): Promise<Alumno | null>;
  /** Incluye los alumnos dados de baja; el nombre lo declara explícito. */
  findByIdIncluyendoBaja(alumnoId: number): Promise<Alumno | null>;
  /** Carga el profesor asignado, si existe. Las colecciones de planes y entrenamientos quedan sin cargar. */
  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null>;
}
