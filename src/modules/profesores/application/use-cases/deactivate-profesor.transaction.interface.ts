import type { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { Profesor } from '../../domain/entities/profesor.entity.js';

export const DEACTIVATE_PROFESOR_TRANSACTION = Symbol(
  'IDeactivateProfesorTransaction',
);

export interface IDeactivateProfesorTransaction {
  commit(
    profesor: Profesor,
    usuario: Usuario,
    actorId: number,
    fecha: Date,
  ): Promise<void>;
}
