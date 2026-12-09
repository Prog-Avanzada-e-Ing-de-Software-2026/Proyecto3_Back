import type { AlumnoNominaData } from '../results/alumno-nomina-data.interface.js';

export const ALUMNO_NOMINA_READER = Symbol('ALUMNO_NOMINA_READER');

export interface AlumnosNominaQuery {
  page: number;
  limit: number;
  nombre: string | undefined;
  activo: boolean | undefined;
  conProfesor: boolean | undefined;
}

export interface IAlumnoNominaReader {
  find(criteria: AlumnosNominaQuery): Promise<{
    items: AlumnoNominaData[];
    total: number;
  }>;
}
