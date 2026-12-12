import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
  ApiOperation,
  ApiOkResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { ActorActual } from '../../../common/presentation/auth/actor-actual.decorator.js';
import { RequierePermiso } from '../../../common/presentation/auth/requiere-permiso.decorator.js';
import { NOMBRES_PERMISO } from '../../auth/domain/catalogos.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { ListAsistenciasUseCase } from '../application/use-cases/list-asistencias.use-case.js';
import { FindRecordUseCase } from '../application/use-cases/find-record.use-case.js';
import { GetEvolucionUseCase } from '../application/use-cases/get-evolucion.use-case.js';
import { ListAsistenciasQueryFactory } from './factories/list-asistencias-query.factory.js';
import type { AsistenciasResult } from '../application/results/asistencias.result.js';
import { FindRecordQueryFactory } from './factories/find-record-query.factory.js';
import type { RecordResult } from '../application/results/record.result.js';
import { GetEvolucionQueryFactory } from './factories/get-evolucion-query.factory.js';
import type { EvolucionResult } from '../application/results/evolucion.result.js';
import {
  SeguimientoParamsDto,
  SeguimientoEjercicioParamsDto,
} from './dto/seguimiento-params.dto.js';
import { PeriodoSeguimientoDto } from './dto/periodo-seguimiento.dto.js';
import {
  AsistenciasResponse,
  RecordResponse,
  EvolucionResponse,
} from './swagger/seguimiento.response.js';

@ApiTags('seguimiento')
@ApiCookieAuth('access')
@ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
@ApiForbiddenResponse({
  description:
    'La consulta requiere entrenamiento:consultar y al alumno titular o su profesor asignado.',
})
@RequierePermiso(NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR)
@Controller('seguimiento')
export class SeguimientoController {
  constructor(
    private readonly asistencias: ListAsistenciasUseCase,
    private readonly record: FindRecordUseCase,
    private readonly evolucion: GetEvolucionUseCase,
  ) {}

  @Get('asistencias/:alumnoId')
  @ApiOperation({
    summary:
      'Consulta asistencias y conteos del período. Por defecto, el último mes.',
  })
  @ApiOkResponse({ type: AsistenciasResponse })
  @ApiSolicitudInvalida()
  listAsistencias(
    @Param() params: SeguimientoParamsDto,
    @Query() dto: PeriodoSeguimientoDto,
    @ActorActual() usuarioId: number,
  ): Promise<AsistenciasResult> {
    const query = ListAsistenciasQueryFactory.fromDto(params, dto);
    return this.asistencias.execute(query, usuarioId);
  }

  @Get('record/:alumnoId/:ejercicioId')
  @ApiOperation({ summary: 'Consulta el récord histórico del ejercicio' })
  @ApiOkResponse({ type: RecordResponse })
  @ApiSolicitudInvalida()
  @ApiNotFoundResponse({ description: 'Ejercicio no disponible.' })
  findRecord(
    @Param() params: SeguimientoEjercicioParamsDto,
    @ActorActual() usuarioId: number,
  ): Promise<RecordResult> {
    const query = FindRecordQueryFactory.fromDto(params);
    return this.record.execute(query, usuarioId);
  }

  @Get('evolucion/:alumnoId/:ejercicioId')
  @ApiOperation({
    summary:
      'Consulta la mejor serie por entrenamiento, semana o mes. Por defecto, los últimos seis meses.',
  })
  @ApiOkResponse({ type: EvolucionResponse })
  @ApiSolicitudInvalida()
  @ApiNotFoundResponse({ description: 'Ejercicio no disponible.' })
  getEvolucion(
    @Param() params: SeguimientoEjercicioParamsDto,
    @Query() dto: PeriodoSeguimientoDto,
    @ActorActual() usuarioId: number,
  ): Promise<EvolucionResult> {
    const query = GetEvolucionQueryFactory.fromDto(params, dto);
    return this.evolucion.execute(query, usuarioId);
  }
}
