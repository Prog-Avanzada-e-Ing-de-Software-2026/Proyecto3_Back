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
import type { AlumnosSeguimientoResult } from '../application/results/alumnos-seguimiento.result.js';
import type { PlanListadoResult } from '../application/results/plan-listado.result.js';
import type { PlanDetalladoResult } from '../application/results/plan-detallado.result.js';
import { CreatePlanUseCase } from '../application/use-cases/create-plan.use-case.js';
import { DeletePlanUseCase } from '../application/use-cases/delete-plan.use-case.js';
import { GetPlanDetalleUseCase } from '../application/use-cases/get-plan-detalle.use-case.js';
import { GetPlanVigenteUseCase } from '../application/use-cases/get-plan-vigente.use-case.js';
import { ListAlumnosSeguimientoUseCase } from '../application/use-cases/list-alumnos-seguimiento.use-case.js';
import { ListPlanesUseCase } from '../application/use-cases/list-planes.use-case.js';
import { UpdatePlanUseCase } from '../application/use-cases/update-plan.use-case.js';
import { CreatePlanDto } from './dto/create-plan.dto.js';
import { ListPlanesDto } from './dto/list-planes.dto.js';
import { PlanParamsDto } from './dto/plan-params.dto.js';
import { PlanVigenteParamsDto } from './dto/plan-vigente-params.dto.js';
import { SeguimientoQueryDto } from './dto/seguimiento-query.dto.js';
import { UpdatePlanDto } from './dto/update-plan.dto.js';
import { PagePlanesListadosResponse } from './swagger/plan-listado.response.js';
import { PlanDetalladoResponse } from './swagger/plan-detallado.response.js';
import { AlumnosSeguimientoResponse } from './swagger/alumnos-seguimiento.response.js';

@ApiTags('planes')
@ApiCookieAuth('access')
@Controller('planes')
export class PlanesController {
  constructor(
    private readonly createPlan: CreatePlanUseCase,
    private readonly deletePlan: DeletePlanUseCase,
    private readonly updatePlan: UpdatePlanUseCase,
    private readonly listPlanes: ListPlanesUseCase,
    private readonly getPlanVigente: GetPlanVigenteUseCase,
    private readonly getPlanDetalle: GetPlanDetalleUseCase,
    private readonly listAlumnosSeguimiento: ListAlumnosSeguimientoUseCase,
  ) {}

  @Post()
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CREAR)
  @ApiOperation({
    summary: 'Registra un plan de entrenamiento para un alumno asignado',
  })
  @ApiCreatedResponse({ type: PlanDetalladoResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil de profesor o la asignación del alumno.',
  })
  @ApiNotFoundResponse({ description: 'El alumno no existe.' })
  @ApiConflictResponse({
    description: 'El alumno está dado de baja o el período se solapa.',
  })
  async create(
    @Body() dto: CreatePlanDto,
    @ActorActual() actorId: number,
  ): Promise<PlanDetalladoResult> {
    return await this.createPlan.execute(dto, actorId);
  }

  @Put(':planId')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_EDITAR)
  @ApiOperation({ summary: 'Modifica un plan del profesor autenticado' })
  @ApiOkResponse({ type: PlanDetalladoResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil de profesor o la asignación del alumno.',
  })
  @ApiNotFoundResponse({
    description: 'El plan no existe o está dado de baja.',
  })
  @ApiConflictResponse({
    description: 'El plan está finalizado o el período se solapa.',
  })
  async update(
    @Param() { planId }: PlanParamsDto,
    @Body() dto: UpdatePlanDto,
    @ActorActual() actorId: number,
  ): Promise<PlanDetalladoResult> {
    return await this.updatePlan.execute(planId, dto, actorId);
  }

  @Delete(':planId')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_ELIMINAR)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Elimina un plan del profesor autenticado' })
  @ApiNoContentResponse({ description: 'El plan fue eliminado.' })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil de profesor o la asignación del alumno.',
  })
  @ApiNotFoundResponse({
    description: 'El plan no existe o está dado de baja.',
  })
  @ApiConflictResponse({
    description: 'El plan tiene entrenamientos asociados.',
  })
  async remove(
    @Param() { planId }: PlanParamsDto,
    @ActorActual() actorId: number,
  ): Promise<void> {
    await this.deletePlan.execute(planId, actorId);
  }

  @Get()
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)
  @ApiOperation({
    summary: 'Lista los planes del profesor autenticado o del alumno titular',
  })
  @ApiOkResponse({ type: PagePlanesListadosResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil activo o la pertenencia del alumno al profesor.',
  })
  @ApiNotFoundResponse({
    description: 'El alumno indicado no existe.',
  })
  async list(
    @Query() dto: ListPlanesDto,
    @ActorActual() actorId: number,
  ): Promise<Page<PlanListadoResult>> {
    return await this.listPlanes.execute(dto, actorId);
  }

  @Get('vigente/:alumnoId')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)
  @ApiOperation({
    summary: 'Consulta el plan vigente de un alumno propio o asignado',
  })
  @ApiOkResponse({ type: PlanDetalladoResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil activo o la pertenencia al alumno.',
  })
  @ApiNotFoundResponse({
    description: 'El alumno no existe o no tiene un plan vigente.',
  })
  async vigente(
    @Param() { alumnoId }: PlanVigenteParamsDto,
    @ActorActual() actorId: number,
  ): Promise<PlanDetalladoResult> {
    return await this.getPlanVigente.execute(alumnoId, actorId);
  }

  @Get('seguimiento')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)
  @ApiOperation({
    summary:
      'Lista los alumnos activos asignados sin plan vigente o con plan por terminar',
  })
  @ApiOkResponse({ type: AlumnosSeguimientoResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso o el perfil de profesor activo.',
  })
  async seguimiento(
    @Query() dto: SeguimientoQueryDto,
    @ActorActual() actorId: number,
  ): Promise<AlumnosSeguimientoResult> {
    return await this.listAlumnosSeguimiento.execute(dto, actorId);
  }

  @Get(':planId')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)
  @ApiOperation({
    summary: 'Consulta un plan por identificador, propio o de un alumno asignado',
  })
  @ApiOkResponse({ type: PlanDetalladoResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso, el perfil activo o la pertenencia del plan.',
  })
  @ApiNotFoundResponse({
    description: 'El plan no existe o está dado de baja.',
  })
  async detalle(
    @Param() { planId }: PlanParamsDto,
    @ActorActual() actorId: number,
  ): Promise<PlanDetalladoResult> {
    return await this.getPlanDetalle.execute(planId, actorId);
  }
}
