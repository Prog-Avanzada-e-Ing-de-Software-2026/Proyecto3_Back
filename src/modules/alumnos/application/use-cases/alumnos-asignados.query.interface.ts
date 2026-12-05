import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';

/**
 * Criterios del listado de alumnos asignados a un profesor. Los valores ya
 * validados por el DTO llegan como datos de lectura.
 */
export interface BuscarAlumnosAsignadosQuery {
  readonly profesorId: number;
  readonly nombre?: string;
  readonly incluirInactivos: boolean;
  readonly page: number;
  readonly limit: number;
}

/**
 * Puerto de lectura del listado de alumnos asignados. Devuelve la página de
 * agregados y el total filtrado; el caso de uso la proyecta.
 */
export interface IAlumnosAsignadosReader {
  listar(query: BuscarAlumnosAsignadosQuery): Promise<Page<Alumno>>;
}
