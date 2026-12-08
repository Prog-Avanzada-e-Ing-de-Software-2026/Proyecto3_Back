import { Injectable } from '@nestjs/common';
import { Transactional } from '@mikro-orm/decorators/legacy';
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

  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null> {
    return this.profesores.findOne({ usuario: usuarioId, activo: true });
  }

  async existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    exceptoId?: number,
  ): Promise<boolean> {
    const cantidad = await this.profesores.count(
      {
        numeroDocumento,
        ...(exceptoId === undefined ? {} : { id: { $ne: exceptoId } }),
      },
      { filters: false },
    );
    return cantidad > 0;
  }

  @Transactional({
    context: (self: MikroOrmProfesorRepository) => self.profesores,
  })
  async createWithUsuario(profesor: Profesor): Promise<void> {
    this.profesores.getEntityManager().persist([profesor.usuario, profesor]);
  }
}
