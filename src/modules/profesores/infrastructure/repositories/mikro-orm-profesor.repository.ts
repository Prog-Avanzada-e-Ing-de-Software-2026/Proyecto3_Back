import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';

@Injectable()
export class MikroOrmProfesorRepository implements IProfesorRepository {
  constructor(
    @InjectRepository(Profesor)
    private readonly profesores: EntityRepository<Profesor>,
  ) {}

  findByIdIncluyendoBaja(
    id: number,
    refrescar = false,
  ): Promise<Profesor | null> {
    return this.profesores.findOne(id, { refresh: refrescar });
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null> {
    return this.profesores.findOne({ usuario: usuarioId, activo: true });
  }
}
