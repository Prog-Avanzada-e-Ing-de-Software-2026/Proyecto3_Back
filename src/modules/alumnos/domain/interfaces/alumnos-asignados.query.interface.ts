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
