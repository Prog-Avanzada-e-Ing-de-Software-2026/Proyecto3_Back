import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { PrepareUsuarioEmailUseCase } from '../../../auth/application/use-cases/prepare-usuario-email.use-case.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { exigirDocumentoProfesorDisponible } from '../../domain/services/exigir-documento-profesor-disponible.js';
import type { UpdateProfesorDto } from '../../presentation/dto/update-profesor.dto.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import type { ProfesorModificadoResult } from '../results/profesor-modificado.result.js';

@Injectable()
export class UpdateProfesorUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: IProfesorRepository,
    private readonly prepareUsuarioEmail: PrepareUsuarioEmailUseCase,
  ) {}

  async execute(
    id: number,
    dto: UpdateProfesorDto,
    actorId: number,
  ): Promise<ProfesorModificadoResult> {
    const actor = exigirActor(actorId);
    const profesor = await this.profesores.findByIdIncluyendoBaja(id);
    if (profesor === null) {
      throw this.profesorNoEncontrado();
    }

    const numeroDocumento = await exigirDocumentoProfesorDisponible(
      dto.numeroDocumento,
      this.profesores,
      profesor.id,
    );
    const { fechaIngreso } = dto;
    profesor.modificarDatos({
      nombre: dto.nombre,
      fechaNacimiento: dto.fechaNacimiento,
      numeroDocumento,
      numeroTelefono: dto.numeroTelefono,
      fechaIngreso:
        fechaIngreso === undefined
          ? profesor.fechaIngreso
          : new Date(fechaIngreso),
    });

    const email = await this.prepareUsuarioEmail.execute(
      profesor.usuarioId,
      dto.email,
    );
    profesor.updatedAt = new Date();
    profesor.updatedById = actor;

    const actualizado = await this.profesores.updateWithUsuario(
      profesor,
      email,
      fechaIngreso !== undefined,
    );
    if (!actualizado) {
      throw this.profesorNoEncontrado();
    }
    return { id, mensaje: 'El profesor fue modificado correctamente.' };
  }

  private profesorNoEncontrado(): ErrorSemantico {
    return new ErrorSemantico(
      'no_encontrado',
      'PROFESOR_NO_ENCONTRADO',
      'El profesor no existe.',
    );
  }
}
