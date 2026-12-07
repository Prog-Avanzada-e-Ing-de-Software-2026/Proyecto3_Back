import type { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';

export const DEACTIVATE_ALUMNO_TRANSACTION = Symbol(
  'IDeactivateAlumnoTransaction',
);

export interface IDeactivateAlumnoTransaction {
  commit(alumno: Alumno, usuario: Usuario): Promise<void>;
}
