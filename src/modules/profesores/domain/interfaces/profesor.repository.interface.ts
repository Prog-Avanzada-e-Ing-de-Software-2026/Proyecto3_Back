import type { Profesor } from '../entities/profesor.entity.js';

export interface IProfesorRepository {
  findByIdIncluyendoBaja(
    id: number,
    refrescar?: boolean,
  ): Promise<Profesor | null>;
  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null>;
}
