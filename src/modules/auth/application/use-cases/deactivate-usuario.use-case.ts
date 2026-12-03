import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { USUARIO_REPOSITORY } from '../../auth.repository-tokens.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';

@Injectable()
export class DeactivateUsuarioUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
  ) {}

  async execute(id: number, actorId: number): Promise<void> {
    const actor = exigirActor(actorId);
    const usuario = await this.usuarios.findById(id);

    if (usuario === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario no existe o está dado de baja.',
      );
    }

    const ahora = new Date();
    usuario.deletedAt = ahora;
    usuario.deletedById = actor;
    usuario.updatedAt = ahora;
    usuario.updatedById = actor;

    await this.usuarios.save(usuario);
  }
}
