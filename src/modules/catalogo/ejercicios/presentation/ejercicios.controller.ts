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
import type { EjercicioListadoResult } from '../application/results/ejercicio-listado.result.js';
import { ListEjerciciosUseCase } from '../application/use-cases/list-ejercicios.use-case.js';
import { ListEjerciciosDto } from './dto/list-ejercicios.dto.js';
import { ListEjerciciosQueryFactory } from './list-ejercicios-query.factory.js';
import { PageEjerciciosResponse } from './swagger/ejercicio-listado.response.js';

@ApiTags('ejercicios')
@ApiCookieAuth('access')
@ApiUnauthorizedResponse({ description: 'No hay una sesión válida' })
@ApiForbiddenResponse({
  description: 'Falta el permiso de consulta de ejercicios',
})
@Controller('ejercicios')
export class EjerciciosController {
  constructor(private readonly listar: ListEjerciciosUseCase) {}

  @Get()
  @RequierePermiso(NOMBRES_PERMISO.EJERCICIO_CONSULTAR)
  @ApiOperation({ summary: 'Busca ejercicios vigentes por nombre o categoría' })
  @ApiOkResponse({
    type: PageEjerciciosResponse,
    description: 'Página de ejercicios vigentes.',
  })
  @ApiSolicitudInvalida()
  listEjercicios(
    @Query() dto: ListEjerciciosDto,
  ): Promise<Page<EjercicioListadoResult>> {
    const query = ListEjerciciosQueryFactory.fromDto(dto);
    return this.listar.execute(query);
  }
}
