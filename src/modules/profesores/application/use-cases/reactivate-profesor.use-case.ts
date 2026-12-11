import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdIncluyendoBajaUseCase } from '../../../auth/application/use-cases/find-usuario-by-id-incluyendo-baja.use-case.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import type { ProfesorReactivadoResult } from '../results/profesor-reactivado.result.js';

@Injectable()
export class ReactivateProfesorUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: IProfesorRepository,
    private readonly findUsuario: FindUsuarioByIdIncluyendoBajaUseCase,
  ) {}

  async execute(
    id: number,
    actorId: number,
  ): Promise<ProfesorReactivadoResult> {
    const actor = exigirActor(actorId);
    const profesor = await this.profesores.findByIdIncluyendoBaja(id);
    if (profesor === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor no existe.',
      );
    }

    profesor.reactivar();
    const usuario = await this.findUsuario.execute(profesor.usuarioId);
    if (usuario === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario no existe.',
      );
    }

    const momento = new Date();
    profesor.deletedAt = null;
    profesor.deletedById = null;
    profesor.updatedAt = momento;
    profesor.updatedById = actor;

    usuario.deletedAt = null;
    usuario.deletedById = null;
    usuario.updatedAt = momento;
    usuario.updatedById = actor;

    await this.profesores.reactivateWithUsuario(profesor, usuario);
    return { id, mensaje: 'El profesor fue reactivado correctamente.' };
  }
}
