import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ActorActual } from '../../../common/presentation/auth/actor-actual.decorator.js';
import { RequierePermiso } from '../../../common/presentation/auth/requiere-permiso.decorator.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { NOMBRES_PERMISO } from '../../auth/domain/catalogos.js';
import { DeactivateProfesorUseCase } from '../application/use-cases/deactivate-profesor.use-case.js';
import { ProfesorIdParamsDto } from './dto/profesor-id-params.dto.js';

@ApiTags('profesores')
@ApiCookieAuth('access')
@Controller('profesores')
export class ProfesoresController {
  constructor(private readonly deactivateProfesor: DeactivateProfesorUseCase) {}

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequierePermiso(NOMBRES_PERMISO.PROFESOR_ELIMINAR)
  @ApiOperation({
    summary:
      'Da de baja a un profesor y deja a sus alumnos sin profesor asignado',
  })
  @ApiSolicitudInvalida()
  @ApiNoContentResponse({ description: 'Profesor dado de baja.' })
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso para dar de baja profesores.',
  })
  @ApiNotFoundResponse({
    description:
      'No existe el profesor o no tiene una cuenta vinculada activa.',
  })
  @ApiConflictResponse({ description: 'El profesor ya está dado de baja.' })
  darDeBaja(
    @Param() { id }: ProfesorIdParamsDto,
    @ActorActual() actorId: number,
  ): Promise<void> {
    return this.deactivateProfesor.execute(id, actorId);
  }
}
