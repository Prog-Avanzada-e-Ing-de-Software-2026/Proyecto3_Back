import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ActorActual } from '../../../common/presentation/auth/actor-actual.decorator.js';
import type { PerfilAlumnoResult } from '../application/results/perfil-alumno.result.js';
import { ReadMiPerfilAlumnoUseCase } from '../application/use-cases/read-mi-perfil-alumno.use-case.js';
import { PerfilAlumnoResponse } from './swagger/perfil-alumno.response.js';

@ApiTags('alumnos')
@ApiCookieAuth('access')
@Controller('alumnos')
export class AlumnosController {
  constructor(private readonly readPerfil: ReadMiPerfilAlumnoUseCase) {}

  @Get('me')
  @ApiOperation({ summary: 'Consulta el perfil del alumno autenticado' })
  @ApiOkResponse({ type: PerfilAlumnoResponse })
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Se requiere un perfil de alumno activo.',
  })
  async readMe(@ActorActual() actorId: number): Promise<PerfilAlumnoResult> {
    return await this.readPerfil.execute(actorId);
  }
}
