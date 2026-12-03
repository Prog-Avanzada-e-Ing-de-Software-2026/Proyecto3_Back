import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../../common/presentation/auth/public.decorator.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { ConfirmPasswordResetUseCase } from '../application/use-cases/confirm-password-reset.use-case.js';
import { RequestPasswordResetUseCase } from '../application/use-cases/request-password-reset.use-case.js';
import { ConfirmPasswordResetDto } from './dto/confirm-password-reset.dto.js';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto.js';

const mensajeSolicitud =
  'Si el email corresponde a una cuenta habilitada, recibirás un enlace para restaurar tu contraseña.';

@ApiTags('auth')
@Controller('auth/password-reset')
export class PasswordResetController {
  constructor(
    private readonly requestReset: RequestPasswordResetUseCase,
    private readonly confirmReset: ConfirmPasswordResetUseCase,
  ) {}

  @Public()
  @Post('request')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Solicita un enlace para restaurar la contraseña' })
  @ApiAcceptedResponse({
    description:
      'Acepta la solicitud sin revelar la existencia de una cuenta ni el estado del envío.',
    schema: {
      type: 'object',
      required: ['message'],
      properties: { message: { type: 'string', example: mensajeSolicitud } },
    },
  })
  @ApiSolicitudInvalida()
  solicitar(
    @Body() dto: RequestPasswordResetDto,
    @Ip() origin: string | undefined,
  ): { message: string } {
    this.requestReset.execute(dto, origin ?? 'unknown');
    return { message: mensajeSolicitud };
  }

  @Public()
  @Post('confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Restaura la contraseña con un token de un solo uso',
    description:
      'Un token no utilizable devuelve el código TOKEN_RESTAURACION_INVALIDO. No inicia sesión.',
  })
  @ApiNoContentResponse({
    description: 'La contraseña se actualizó y el enlace fue consumido.',
  })
  @ApiSolicitudInvalida()
  async confirmar(@Body() dto: ConfirmPasswordResetDto): Promise<void> {
    await this.confirmReset.execute(dto);
  }
}
