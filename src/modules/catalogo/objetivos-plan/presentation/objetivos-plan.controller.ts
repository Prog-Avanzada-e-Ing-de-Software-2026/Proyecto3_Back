import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { RequierePermiso } from '../../../../common/presentation/auth/requiere-permiso.decorator.js';
import { ApiSolicitudInvalida } from '../../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { NOMBRES_PERMISO } from '../../../auth/domain/catalogos.js';
import type { ObjetivoPlanListadoResult } from '../application/results/objetivo-plan-listado.result.js';
import { ListObjetivosPlanUseCase } from '../application/use-cases/list-objetivos-plan.use-case.js';
import { ListObjetivosPlanDto } from './dto/list-objetivos-plan.dto.js';
import { PageObjetivosPlanResponse } from './swagger/objetivo-plan-listado.response.js';

@ApiTags('objetivos-plan')
@ApiCookieAuth('access')
@Controller('objetivos-plan')
export class ObjetivosPlanController {
  constructor(private readonly listObjetivos: ListObjetivosPlanUseCase) {}

  @Get()
  @RequierePermiso(NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR)
  @ApiOperation({ summary: 'Lista los objetivos de plan vigentes' })
  @ApiOkResponse({ type: PageObjetivosPlanResponse })
  @ApiSolicitudInvalida()
  @ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
  @ApiForbiddenResponse({ description: 'Falta el permiso requerido.' })
  async list(
    @Query() dto: ListObjetivosPlanDto,
  ): Promise<Page<ObjetivoPlanListadoResult>> {
    return await this.listObjetivos.execute({ page: dto.page, limit: dto.limit });
  }
}
