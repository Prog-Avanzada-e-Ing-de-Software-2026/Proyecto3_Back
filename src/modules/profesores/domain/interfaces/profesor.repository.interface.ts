import type { Profesor } from '../entities/profesor.entity.js';
import type { ListProfesoresQuery } from './list-profesores.query.js';
import type { ProfesorNominaData } from './profesor-nomina.js';

export interface IProfesorRepository {
  findActivoById(id: number): Promise<Profesor | null>;
  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null>;
  existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    exceptoId?: number,
  ): Promise<boolean>;
  createWithUsuario(profesor: Profesor): Promise<void>;
  updateWithUsuario(
    profesor: Profesor,
    email: string,
    actualizarFechaIngreso: boolean,
  ): Promise<boolean>;
  listProfesores(
    query: ListProfesoresQuery,
  ): Promise<{ items: ProfesorNominaData[]; total: number }>; 
  //el repositorio realiza un mapeo inicial, para evitar tener que traer todos los alumnos a fin de obtener su cantidad
}
