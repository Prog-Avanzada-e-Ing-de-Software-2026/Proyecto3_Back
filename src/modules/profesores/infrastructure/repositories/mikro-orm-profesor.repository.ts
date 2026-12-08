import { Injectable } from '@nestjs/common';
import { UniqueConstraintViolationException } from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import { ProfesorDocumentoDuplicadoError } from '../../domain/errors/profesor-documento-duplicado.error.js';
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

  async createWithUsuario(profesor: Profesor): Promise<void> {
    try {
      await this.persistAlta(profesor);
    } catch (error) {
      if (
        error instanceof UniqueConstraintViolationException &&
        'constraint' in error
      ) {
        switch (error.constraint) {
          case 'profesor_numero_documento_unique':
            throw new ProfesorDocumentoDuplicadoError();
          case 'usuario_email_unique':
            throw new ErrorSemantico(
              'conflicto',
              'USUARIO_DUPLICADO',
              'El email ya pertenece a otro usuario.',
            );
        }
      }
      throw error;
    }
  }

  @Transactional({
    context: (self: MikroOrmProfesorRepository) => self.profesores,
  })
  private async persistAlta(profesor: Profesor): Promise<void> {
    this.profesores.getEntityManager().persist([profesor.usuario, profesor]);
  }
}
