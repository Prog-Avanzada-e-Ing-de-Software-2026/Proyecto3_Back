import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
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
import type { AlumnoModificadoResult } from '../application/results/alumno-modificado.result.js';
import type { AlumnoNominaResult } from '../application/results/alumno-nomina.result.js';
import type { AlumnoReactivadoResult } from '../application/results/alumno-reactivado.result.js';
import type { AlumnoRegistradoResult } from '../application/results/alumno-registrado.result.js';
import type { PerfilAlumnoResult } from '../application/results/perfil-alumno.result.js';
import type { ProfesorAsignadoResult } from '../application/results/profesor-asignado.result.js';
import { AssignProfesorUseCase } from '../application/use-cases/assign-profesor.use-case.js';
import { CreateAlumnoUseCase } from '../application/use-cases/create-alumno.use-case.js';
import { DeactivateAlumnoUseCase } from '../application/use-cases/deactivate-alumno.use-case.js';
import { ListAlumnosAsignadosUseCase } from '../application/use-cases/list-alumnos-asignados.use-case.js';
import { ListAlumnosNominaUseCase } from '../application/use-cases/list-alumnos-nomina.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from '../application/use-cases/read-mi-perfil-alumno.use-case.js';
import { ReactivateAlumnoUseCase } from '../application/use-cases/reactivate-alumno.use-case.js';
import { UpdateAlumnoUseCase } from '../application/use-cases/update-alumno.use-case.js';
import { AlumnoIdParamsDto } from './dto/alumno-id-params.dto.js';
import { AssignProfesorDto } from './dto/assign-profesor.dto.js';
import { CreateAlumnoDto } from './dto/create-alumno.dto.js';
import { ListAlumnosAsignadosDto } from './dto/list-alumnos-asignados.dto.js';
import { ListAlumnosNominaDto } from './dto/list-alumnos-nomina.dto.js';
import { UpdateAlumnoDto } from './dto/update-alumno.dto.js';
import { ListAlumnosNominaQueryFactory } from './factories/list-alumnos-nomina-query.factory.js';
import { PageAlumnosNominaResponse } from './swagger/alumno-nomina.response.js';
import { PageAlumnosAsignadosResponse } from './swagger/alumno-asignado.response.js';
import { PerfilAlumnoResponse } from './swagger/perfil-alumno.response.js';

@ApiTags('alumnos')
@ApiCookieAuth('access')
@Controller('alumnos')
export class AlumnosController {
  constructor(
    private readonly readPerfil: ReadMiPerfilAlumnoUseCase,
    private readonly listAsignados: ListAlumnosAsignadosUseCase,
    private readonly listNomina: ListAlumnosNominaUseCase,
    private readonly deactivateAlumno: DeactivateAlumnoUseCase,
    private readonly createAlumno: CreateAlumnoUseCase,
    private readonly updateAlumno: UpdateAlumnoUseCase,
    private readonly reactivateAlumno: ReactivateAlumnoUseCase,
    private readonly assignProfesor: AssignProfesorUseCase,
  ) {}

  @Post()
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_CREAR)
  @ApiOperation({
    summary: 'Da de alta a un alumno con un profesor activo y crea su usuario',
  })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El alumno fue registrado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso alumno:crear.' })
  @ApiNotFoundResponse({
    description: 'El profesor no existe o el rol Alumno no está disponible.',
  })
  @ApiConflictResponse({
    description:
      'El documento o el email ya están registrados, o el profesor no está activo.',
  })
  @ApiInternalServerErrorResponse({
    description: 'No se pudo confirmar el alta.',
  })
  create(
    @Body() dto: CreateAlumnoDto,
    @ActorActual() actorId: number,
  ): Promise<AlumnoRegistradoResult> {
    return this.createAlumno.execute(dto, actorId);
  }

  @Put(':id')
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_EDITAR)
  @ApiOperation({
    summary: 'Modifica los datos del alumno y el email de su usuario',
    description:
      'Admite alumnos activos y dados de baja. La edición conserva el estado del perfil, su profesor asignado y su cuenta.',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El alumno fue modificado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso alumno:editar.' })
  @ApiNotFoundResponse({
    description: 'El alumno o su usuario no está disponible.',
  })
  @ApiConflictResponse({
    description: 'El email o el documento ya están registrados.',
  })
  update(
    @Param() { id }: AlumnoIdParamsDto,
    @Body() dto: UpdateAlumnoDto,
    @ActorActual() actorId: number,
  ): Promise<AlumnoModificadoResult> {
    return this.updateAlumno.execute(id, dto, actorId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_ELIMINAR)
  @ApiOperation({ summary: 'Da de baja a un alumno y a su cuenta vinculada' })
  @ApiSolicitudInvalida()
  @ApiNoContentResponse({ description: 'Alumno dado de baja.' })
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso para dar de baja alumnos.',
  })
  @ApiNotFoundResponse({
    description: 'No existe el alumno o no tiene una cuenta vinculada activa.',
  })
  @ApiConflictResponse({ description: 'El alumno ya está dado de baja.' })
  darDeBaja(
    @Param() { id }: AlumnoIdParamsDto,
    @ActorActual() actorId: number,
  ): Promise<void> {
    return this.deactivateAlumno.execute(id, actorId);
  }

  @Post(':id/reactivar')
  @HttpCode(HttpStatus.OK)
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_REACTIVAR)
  @ApiOperation({
    summary: 'Reactiva al alumno junto con su usuario existente',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El alumno fue reactivado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso alumno:reactivar.' })
  @ApiNotFoundResponse({
    description: 'El alumno o su usuario vinculado no existe.',
  })
  @ApiConflictResponse({
    description:
      'El alumno ya está activo o el estado cambió durante la operación.',
  })
  reactivar(
    @Param() { id }: AlumnoIdParamsDto,
    @ActorActual() actorId: number,
  ): Promise<AlumnoReactivadoResult> {
    return this.reactivateAlumno.execute(id, actorId);
  }

  @Put(':id/profesor')
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_ASIGNAR)
  @ApiOperation({
    summary: 'Asigna o reasigna el profesor de un alumno activo',
    description:
      'Admite alumnos activos con o sin profesor previo y exige un profesor activo. Conserva los planes, los entrenamientos y la autoría histórica.',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El profesor fue asignado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso alumno:asignar.' })
  @ApiNotFoundResponse({
    description: 'El alumno o el profesor no existe.',
  })
  @ApiConflictResponse({
    description:
      'El alumno o el profesor está inactivo, o el estado cambió durante la operación.',
  })
  asignarProfesor(
    @Param() { id }: AlumnoIdParamsDto,
    @Body() dto: AssignProfesorDto,
    @ActorActual() actorId: number,
  ): Promise<ProfesorAsignadoResult> {
    return this.assignProfesor.execute(id, dto.profesorId, actorId);
  }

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

  @Get('nomina')
  @RequierePermiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR_NOMINA)
  @ApiOperation({ summary: 'Consulta la nómina general de alumnos' })
  @ApiOkResponse({ type: PageAlumnosNominaResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso para consultar la nómina.',
  })
  listarNomina(
    @Query() dto: ListAlumnosNominaDto,
  ): Promise<Page<AlumnoNominaResult>> {
    const query = ListAlumnosNominaQueryFactory.fromDto(dto);
    return this.listNomina.execute(query);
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
