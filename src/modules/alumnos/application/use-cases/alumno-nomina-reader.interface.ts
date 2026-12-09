import type { AlumnoNominaData } from '../results/alumno-nomina-data.interface.js';
import type { ListAlumnosNominaQuery } from './list-alumnos-nomina.query.interface.js';

export const ALUMNO_NOMINA_READER = Symbol('ALUMNO_NOMINA_READER');

export interface IAlumnoNominaReader {
  find(query: ListAlumnosNominaQuery): Promise<{
    items: AlumnoNominaData[];
    total: number;
  }>;
}
