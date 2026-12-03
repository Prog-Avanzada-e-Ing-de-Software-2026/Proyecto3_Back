import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Page } from '../../../common/application/pagination/page.interface.js';
import { ActorActual } from '../../../common/presentation/auth/actor-actual.decorator.js';
import { RequierePermiso } from '../../../common/presentation/auth/requiere-permiso.decorator.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { NOMBRES_PERMISO } from '../../auth/domain/catalogos.js';
import type { AlumnoAsignadoResult } from '../application/results/alumno-asignado.result.js';
import type { PerfilAlumnoResult } from '../application/results/perfil-alumno.result.js';
import { ListAlumnosAsignadosUseCase } from '../application/use-cases/list-alumnos-asignados.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from '../application/use-cases/read-mi-perfil-alumno.use-case.js';
import { ListAlumnosAsignadosDto } from './dto/list-alumnos-asignados.dto.js';
import { PageAlumnosAsignadosResponse } from './swagger/alumno-asignado.response.js';
import { PerfilAlumnoResponse } from './swagger/perfil-alumno.response.js';

@ApiTags('alumnos')
@ApiCookieAuth('access')
@Controller('alumnos')
export class AlumnosController {
  constructor(
    private readonly readPerfil: ReadMiPerfilAlumnoUseCase,
    private readonly listAsignados: ListAlumnosAsignadosUseCase,
  ) {}

  @Get('asignados')
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR)
  @ApiOperation({
    summary: 'Lista los alumnos activos asignados al profesor autenticado',
  })
  @ApiOkResponse({ type: PageAlumnosAsignadosResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso o un perfil de profesor activo.',
  })
  async listarAsignados(
    @Query() dto: ListAlumnosAsignadosDto,
    @ActorActual() actorId: number,
  ): Promise<Page<AlumnoAsignadoResult>> {
    return await this.listAsignados.execute(dto, actorId);
  }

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
