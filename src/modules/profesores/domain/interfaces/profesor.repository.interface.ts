import type { Profesor } from '../entities/profesor.entity.js';

export interface IProfesorRepository {
  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null>;
  existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    exceptoId?: number,
  ): Promise<boolean>;
  createWithUsuario(profesor: Profesor): Promise<void>;
}
