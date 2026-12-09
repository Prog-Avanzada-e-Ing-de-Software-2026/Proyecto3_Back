export interface AlumnosNominaQuery {
  page: number;
  limit: number;
  nombre: string | undefined;
  activo: boolean | undefined;
  conProfesor: boolean | undefined;
}
