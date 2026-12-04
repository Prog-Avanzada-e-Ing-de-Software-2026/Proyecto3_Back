import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
import type { PlanListadoResult } from '../application/results/plan-listado.result.js';
import type { PlanRegistradoResult } from '../application/results/plan-registrado.result.js';
import type { PlanVigenteResult } from '../application/results/plan-vigente.result.js';
import { CreatePlanUseCase } from '../application/use-cases/create-plan.use-case.js';
import { GetPlanDetalleUseCase } from '../application/use-cases/get-plan-detalle.use-case.js';
import { GetPlanVigenteUseCase } from '../application/use-cases/get-plan-vigente.use-case.js';
import { ListPlanesUseCase } from '../application/use-cases/list-planes.use-case.js';
import { CreatePlanDto } from './dto/create-plan.dto.js';
import { ListPlanesDto } from './dto/list-planes.dto.js';
import { PlanParamsDto } from './dto/plan-params.dto.js';
import { PlanVigenteParamsDto } from './dto/plan-vigente-params.dto.js';
import { PagePlanesListadosResponse } from './swagger/plan-listado.response.js';
import { PlanRegistradoResponse } from './swagger/plan-registrado.response.js';
import { PlanVigenteResponse } from './swagger/plan-vigente.response.js';

@ApiTags('planes')
@ApiCookieAuth('access')
@Controller('planes')
export class PlanesController {
  constructor(
    private readonly createPlan: CreatePlanUseCase,
    private readonly listPlanes: ListPlanesUseCase,
    private readonly getPlanVigente: GetPlanVigenteUseCase,
    private readonly getPlanDetalle: GetPlanDetalleUseCase,
  ) {}

  @Post()
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CREAR)
  @ApiOperation({
    summary: 'Registra un plan de entrenamiento para un alumno asignado',
  })
  @ApiCreatedResponse({ type: PlanRegistradoResponse })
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
  ): Promise<PlanRegistradoResult> {
    return await this.createPlan.execute(dto, actorId);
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
    description: 'El alumno indicado no existe o está inactivo.',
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
  @ApiOkResponse({ type: PlanVigenteResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description:
      'Falta el permiso, el perfil activo o la pertenencia al alumno.',
  })
  @ApiNotFoundResponse({
    description:
      'El alumno no existe, está inactivo o no tiene un plan vigente.',
  })
  async vigente(
    @Param() { alumnoId }: PlanVigenteParamsDto,
    @ActorActual() actorId: number,
  ): Promise<PlanVigenteResult> {
    return await this.getPlanVigente.execute(alumnoId, actorId);
  }

  @Get(':planId')
  @RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)
  @ApiOperation({
    summary: 'Consulta un plan por identificador, propio o de un alumno asignado',
  })
  @ApiOkResponse({ type: PlanVigenteResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({
    description: 'Falta el permiso, el perfil activo o la pertenencia al plan.',
  })
  @ApiNotFoundResponse({
    description: 'El plan no existe, está dado de baja o su alumno no está activo.',
  })
  async detalle(
    @Param() { planId }: PlanParamsDto,
    @ActorActual() actorId: number,
  ): Promise<PlanVigenteResult> {
    return await this.getPlanDetalle.execute(planId, actorId);
  }
}
