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
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
import type { ProfesorModificadoResult } from '../application/results/profesor-modificado.result.js';
import type { ProfesorNominaResult } from '../application/results/profesor-nomina.result.js';
import type { ProfesorReactivadoResult } from '../application/results/profesor-reactivado.result.js';
import type { ProfesorRegistradoResult } from '../application/results/profesor-registrado.result.js';
import { CreateProfesorUseCase } from '../application/use-cases/create-profesor.use-case.js';
import { DeactivateProfesorUseCase } from '../application/use-cases/deactivate-profesor.use-case.js';
import { ListProfesoresUseCase } from '../application/use-cases/list-profesores.use-case.js';
import { ReactivateProfesorUseCase } from '../application/use-cases/reactivate-profesor.use-case.js';
import { UpdateProfesorUseCase } from '../application/use-cases/update-profesor.use-case.js';
import { CreateProfesorDto } from './dto/create-profesor.dto.js';
import { ListProfesoresDto } from './dto/list-profesores.dto.js';
import { ProfesorIdParamsDto } from './dto/profesor-id-params.dto.js';
import { UpdateProfesorDto } from './dto/update-profesor.dto.js';
import { ListProfesoresQueryFactory } from './factories/list-profesores-query.factory.js';
import { PageProfesoresNominaResponse } from './swagger/profesor-nomina.response.js';

@ApiTags('profesores')
@ApiCookieAuth('access')
@Controller('profesores')
export class ProfesoresController {
  constructor(
    private readonly createProfesor: CreateProfesorUseCase,
    private readonly deactivateProfesor: DeactivateProfesorUseCase,
    private readonly listProfesores: ListProfesoresUseCase,
    private readonly updateProfesor: UpdateProfesorUseCase,
    private readonly reactivateProfesor: ReactivateProfesorUseCase,
  ) {}

  @Get()
  @RequierePermiso(NOMBRES_PERMISO.PROFESOR_CONSULTAR)
  @ApiOperation({
    summary: 'Consulta la nómina de profesores por nombre y estado',
    description: 'Una consulta sin coincidencias devuelve una página vacía.',
  })
  @ApiOkResponse({ type: PageProfesoresNominaResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso profesor:consultar.' })
  list(@Query() dto: ListProfesoresDto): Promise<Page<ProfesorNominaResult>> {
    const query = ListProfesoresQueryFactory.fromDto(dto);
    return this.listProfesores.execute(query);
  }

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

  @Put(':id')
  @RequierePermiso(NOMBRES_PERMISO.PROFESOR_EDITAR)
  @ApiOperation({
    summary: 'Modifica los datos del profesor y el email de su usuario',
    description:
      'Admite profesores activos y dados de baja. La edición conserva el estado del perfil y de su cuenta.',
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El profesor fue modificado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso profesor:editar.' })
  @ApiNotFoundResponse({
    description: 'El profesor o su usuario no está disponible.',
  })
  @ApiConflictResponse({
    description: 'El email o el documento ya están registrados.',
  })
  update(
    @Param() { id }: ProfesorIdParamsDto,
    @Body() dto: UpdateProfesorDto,
    @ActorActual() actorId: number,
  ): Promise<ProfesorModificadoResult> {
    return this.updateProfesor.execute(id, dto, actorId);
  }

  @Post(':id/reactivar')
  @HttpCode(HttpStatus.OK)
  @RequierePermiso(NOMBRES_PERMISO.PROFESOR_REACTIVAR)
  @ApiOperation({ summary: 'Reactiva el profesor y su usuario existente' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['id', 'mensaje'],
      properties: {
        id: { type: 'integer', example: 1 },
        mensaje: {
          type: 'string',
          example: 'El profesor fue reactivado correctamente.',
        },
      },
    },
  })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso profesor:reactivar.' })
  @ApiNotFoundResponse({ description: 'El profesor o su usuario no existe.' })
  @ApiConflictResponse({ description: 'El profesor ya está activo.' })
  reactivate(
    @Param() { id }: ProfesorIdParamsDto,
    @ActorActual() actorId: number,
  ): Promise<ProfesorReactivadoResult> {
    return this.reactivateProfesor.execute(id, actorId);
  }
}
