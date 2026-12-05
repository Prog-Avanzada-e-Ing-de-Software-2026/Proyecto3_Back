import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  PASSWORD_HASHER,
  USUARIO_REPOSITORY,
} from '../../auth.repository-tokens.js';
import { exigirCredencial } from '../../domain/credencial.js';
import type { IPasswordHasher } from '../../domain/interfaces/password-hasher.interface.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';
import type { ConfirmPasswordResetDto } from '../../presentation/dto/confirm-password-reset.dto.js';
import {
  hashPasswordResetToken,
  hasPasswordResetTokenFormat,
} from '../services/password-reset-token.js';

@Injectable()
export class ConfirmPasswordResetUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: IPasswordHasher,
  ) {}

  async execute(dto: ConfirmPasswordResetDto): Promise<void> {
    exigirCredencial(dto.newPassword);
    if (!hasPasswordResetTokenFormat(dto.token)) throw invalidToken();

    const tokenHash = hashPasswordResetToken(dto.token);
    // A preliminary read avoids expensive hashing for unknown tokens; it never authorizes the write.
    if (!(await this.usuarios.canConfirmPasswordReset(tokenHash)))
      throw invalidToken();

    let passwordHash: string;
    try {
      passwordHash = await this.hasher.hash(dto.newPassword);
    } catch {
      throw new Error('Password hashing failed during password reset.');
    }

    const confirmed = await this.usuarios.confirmPasswordReset(
      tokenHash,
      (usuario, momento) => {
        usuario.restaurarContrasena(passwordHash);
        usuario.updatedAt = momento;
        usuario.updatedById = usuario.id;
      },
    );
    if (!confirmed) throw invalidToken();
  }
}

function invalidToken(): ErrorSemantico {
  return new ErrorSemantico(
    'entrada_invalida',
    'TOKEN_RESTAURACION_INVALIDO',
    'El enlace de restauración no es válido.',
  );
}
