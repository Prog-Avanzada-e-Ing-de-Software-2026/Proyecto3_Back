import type { Profesor } from '../entities/profesor.entity.js';

export interface IProfesorRepository {
  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null>;
}
