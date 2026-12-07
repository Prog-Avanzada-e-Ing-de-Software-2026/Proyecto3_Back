import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { Alumno } from '../entities/alumno.entity.js';
import type { BuscarAlumnosAsignadosQuery } from './alumnos-asignados.query.interface.js';

export interface IAlumnoRepository {
  findById(alumnoId: number): Promise<Alumno | null>;
  listarAsignados(query: BuscarAlumnosAsignadosQuery): Promise<Page<Alumno>>;
  /** Incluye los alumnos dados de baja; el nombre lo declara explícito. */
  findByIdIncluyendoBaja(alumnoId: number, refrescar?: boolean): Promise<Alumno | null>;
  /** Carga el profesor asignado, si existe. Las colecciones de planes y entrenamientos quedan sin cargar. */
  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null>;
}
