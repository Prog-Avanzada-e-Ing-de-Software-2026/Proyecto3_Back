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
import { PaginacionConRangoDeFechasDto } from '../../../common/presentation/dto/paginacion-con-rango-de-fechas.dto.js';
import { ListEntrenamientosQueryFactory } from './queries/list-entrenamientos-query.factory.js';
import { ApiSolicitudInvalida } from '../../../common/presentation/swagger/solicitud-invalida.decorator.js';
import { NOMBRES_PERMISO } from '../../auth/domain/catalogos.js';
import type { EntrenamientoDetalleResult } from '../application/results/entrenamiento-detalle.result.js';
import type { EntrenamientoResumenResult } from '../application/results/entrenamiento-resumen.result.js';
import { CreateEntrenamientoUseCase } from '../application/use-cases/create-entrenamiento.use-case.js';
import { FindEntrenamientoByIdUseCase } from '../application/use-cases/find-entrenamiento-by-id.use-case.js';
import { ListEntrenamientosUseCase } from '../application/use-cases/list-entrenamientos.use-case.js';
import { FindUltimaCargaUseCase } from '../application/use-cases/find-ultima-carga.use-case.js';
import type { UltimaCargaResult } from '../application/results/ultima-carga.result.js';
import { CreateEntrenamientoDto } from './dto/create-entrenamiento.dto.js';
import { UltimaCargaParamsDto } from './dto/ultima-carga-params.dto.js';
import { EntrenamientoParamsDto } from './dto/entrenamiento-params.dto.js';
import { HistorialEntrenamientosParamsDto } from './dto/historial-entrenamientos-params.dto.js';
import {
  EntrenamientoDetalleResponse,
  EntrenamientoResumenResponse,
  PageEntrenamientosResponse,
  UltimaCargaResponse,
} from './swagger/entrenamientos.response.js';

@ApiTags('entrenamientos')
@ApiCookieAuth('access')
@ApiUnauthorizedResponse({ description: 'La sesión no es válida.' })
@ApiForbiddenResponse({
  description:
    'Falta el permiso, el perfil activo o la pertenencia al recurso.',
})
@RequierePermiso(NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR)
@Controller('entrenamientos')
export class EntrenamientosController {
  constructor(
    private readonly createEntrenamiento: CreateEntrenamientoUseCase,
    private readonly findUltimaCarga: FindUltimaCargaUseCase,
    private readonly listEntrenamientos: ListEntrenamientosUseCase,
    private readonly findEntrenamiento: FindEntrenamientoByIdUseCase,
  ) {}

  @Post()
  @RequierePermiso(NOMBRES_PERMISO.ENTRENAMIENTO_CREAR)
  @ApiOperation({
    summary: 'Registra un entrenamiento finalizado del alumno autenticado',
  })
  @ApiCreatedResponse({ type: EntrenamientoResumenResponse })
  @ApiSolicitudInvalida()
  @ApiNotFoundResponse({
    description: 'Un ejercicio solicitado no está disponible.',
  })
  @ApiConflictResponse({ description: 'El alumno no tiene un plan vigente.' })
  async create(
    @Body() dto: CreateEntrenamientoDto,
    @ActorActual() usuarioId: number,
  ): Promise<EntrenamientoResumenResult> {
    return await this.createEntrenamiento.execute(dto, usuarioId);
  }

  @Get('historial/:alumnoId')
  @ApiOperation({ summary: 'Lista el historial del alumno propio o asignado' })
  @ApiOkResponse({ type: PageEntrenamientosResponse })
  @ApiSolicitudInvalida()
  async list(
    @Param() { alumnoId }: HistorialEntrenamientosParamsDto,
    @Query() dto: PaginacionConRangoDeFechasDto,
    @ActorActual() usuarioId: number,
  ): Promise<Page<EntrenamientoResumenResult>> {
    const query = ListEntrenamientosQueryFactory.fromDto(dto);
    return await this.listEntrenamientos.execute(alumnoId, query, usuarioId);
  }

  @Get('ultima-carga/:ejercicioId')
  @ApiOperation({ summary: 'Consulta la última carga propia de un ejercicio' })
  @ApiOkResponse({ type: UltimaCargaResponse })
  @ApiNotFoundResponse({ description: 'El ejercicio no está disponible.' })
  @ApiSolicitudInvalida()
  async ultimaCarga(
    @Param() { ejercicioId }: UltimaCargaParamsDto,
    @ActorActual() usuarioId: number,
  ): Promise<{ ultimaCarga: UltimaCargaResult | null }> {
    return await this.findUltimaCarga.execute(ejercicioId, usuarioId);
  }

  @Get(':entrenamientoId')
  @ApiOperation({
    summary: 'Consulta un entrenamiento propio o de un alumno asignado',
  })
  @ApiOkResponse({ type: EntrenamientoDetalleResponse })
  @ApiNotFoundResponse({ description: 'El entrenamiento no está disponible.' })
  @ApiSolicitudInvalida()
  async findById(
    @Param() { entrenamientoId }: EntrenamientoParamsDto,
    @ActorActual() usuarioId: number,
  ): Promise<EntrenamientoDetalleResult> {
    return await this.findEntrenamiento.execute(entrenamientoId, usuarioId);
  }
}
