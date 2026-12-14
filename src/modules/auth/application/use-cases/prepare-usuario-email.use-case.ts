import { Inject, Injectable } from '@nestjs/common';
import { normalizarEmail } from '../../../../common/domain/validaciones.js';
import { USUARIO_REPOSITORY } from '../../auth.repository-tokens.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';
import { exigirEmailDisponible } from '../services/exigir-email-disponible.js';

@Injectable()
export class PrepareUsuarioEmailUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
  ) {}

  async execute(usuarioId: number, nuevoEmail: string): Promise<string> {
    const email = normalizarEmail(nuevoEmail);
    await exigirEmailDisponible(email, this.usuarios, usuarioId);
    return email;
  }
}
