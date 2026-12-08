import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ActorActual } from '../../../common/presentation/auth/actor-actual.decorator.js';
import { RequierePermiso } from '../../../common/presentation/auth/requiere-permiso.decorator.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { NOMBRES_PERMISO } from '../../auth/domain/catalogos.js';
import type { ProfesorRegistradoResult } from '../application/results/profesor-registrado.result.js';
import { CreateProfesorUseCase } from '../application/use-cases/create-profesor.use-case.js';
import { CreateProfesorDto } from './dto/create-profesor.dto.js';

@ApiTags('profesores')
@ApiCookieAuth('access')
@Controller('profesores')
export class ProfesoresController {
  constructor(private readonly createProfesor: CreateProfesorUseCase) {}

  @Post()
  @RequierePermiso(NOMBRES_PERMISO.PROFESOR_CREAR)
  @ApiOperation({ summary: 'Da de alta a un profesor y crea su usuario' })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El profesor fue registrado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso profesor:crear.' })
  @ApiNotFoundResponse({
    description: 'El rol Profesor no existe o está dado de baja.',
  })
  @ApiConflictResponse({
    description: 'El email o el documento ya están registrados.',
  })
  create(
    @Body() dto: CreateProfesorDto,
    @ActorActual() actorId: number,
  ): Promise<ProfesorRegistradoResult> {
    return this.createProfesor.execute(dto, actorId);
  }
}
