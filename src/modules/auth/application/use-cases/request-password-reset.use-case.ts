import { Inject, Injectable } from '@nestjs/common';
import {
  MAIL_SENDER,
  type IMailSender,
} from '../../../../common/application/mail/mail-sender.interface.js';
import { normalizarEmail } from '../../../../common/domain/validaciones.js';
import { USUARIO_REPOSITORY } from '../../auth.repository-tokens.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';
import type { RequestPasswordResetDto } from '../../presentation/dto/request-password-reset.dto.js';
import {
  PASSWORD_RESET_CONFIG,
  type PasswordResetConfig,
} from '../services/password-reset-config.interface.js';
import {
  PASSWORD_RESET_DISPATCHER,
  type IPasswordResetDispatcher,
} from '../services/password-reset-dispatcher.interface.js';
import {
  createPasswordResetToken,
  hashPasswordResetToken,
} from '../services/password-reset-token.js';

@Injectable()
export class RequestPasswordResetUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
    @Inject(MAIL_SENDER) private readonly mailSender: IMailSender,
    @Inject(PASSWORD_RESET_CONFIG) private readonly config: PasswordResetConfig,
    @Inject(PASSWORD_RESET_DISPATCHER)
    private readonly dispatcher: IPasswordResetDispatcher,
  ) {}

  execute(dto: RequestPasswordResetDto, origin: string): void {
    const email = normalizarEmail(dto.email);
    this.dispatcher.schedule(email, origin, () => this.sendLink(email));
  }

  private async sendLink(email: string): Promise<void> {
    const ttlSeconds = this.config.ttlSeconds;
    const token = createPasswordResetToken();
    const expiresAt = new Date(Date.now() + ttlSeconds * 1_000);
    const recipient = await this.usuarios.issuePasswordReset(
      email,
      hashPasswordResetToken(token),
      expiresAt,
    );
    if (recipient === null) return;

    const link = this.config.createLink(token);
    await this.mailSender.send({
      to: recipient,
      subject: 'Restauración de contraseña',
      text: `Para restaurar tu contraseña, abre este enlace:\n${link}\n\nEl enlace vence ${formatLifetime(ttlSeconds)} después de su emisión. Si no solicitaste la restauración, puedes ignorar este correo.`,
    });
  }
}

function formatLifetime(seconds: number): string {
  if (seconds === 1) return '1 segundo';
  if (seconds === 60) return '1 minuto';
  if (seconds % 60 === 0) return `${seconds / 60} minutos`;
  return `${seconds} segundos`;
}
