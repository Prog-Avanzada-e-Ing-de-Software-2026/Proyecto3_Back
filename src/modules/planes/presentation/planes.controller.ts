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
import type { PlanRegistradoResult } from '../application/results/plan-registrado.result.js';
import { CreatePlanUseCase } from '../application/use-cases/create-plan.use-case.js';
import { CreatePlanDto } from './dto/create-plan.dto.js';
import { PlanRegistradoResponse } from './swagger/plan-registrado.response.js';

@ApiTags('planes')
@ApiCookieAuth('access')
@Controller('planes')
export class PlanesController {
  constructor(private readonly createPlan: CreatePlanUseCase) {}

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
}
