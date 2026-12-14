import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { USUARIO_REPOSITORY } from '../../auth.repository-tokens.js';
import { NOMBRES_ROL } from '../../domain/catalogos.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';
import { CreateUsuarioUseCase } from './create-usuario.use-case.js';

@Injectable()
export class CreateUsuarioInicialUseCase {
  constructor(
    private readonly createUsuario: CreateUsuarioUseCase,
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
  ) {}

  async execute(email: string, password: string): Promise<void> {
    try {
      const usuario = await this.createUsuario.execute({
        email,
        password,
        rolNombre: NOMBRES_ROL.ADMINISTRADOR,
      });
      await this.usuarios.save(usuario);
    } catch (error) {
      if (
        error instanceof ErrorSemantico &&
        error.codigo === 'USUARIO_DUPLICADO'
      ) {
        return;
      }
      throw error;
    }
  }
}
