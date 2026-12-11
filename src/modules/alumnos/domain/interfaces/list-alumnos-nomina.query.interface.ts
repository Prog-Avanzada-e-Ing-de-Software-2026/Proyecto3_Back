export interface ListAlumnosNominaQuery {
  page: number;
  limit: number;
  nombre?: string;
  activo?: boolean;
  conProfesor?: boolean;
}
