import { AuthorizeSeguimientoService } from '../services/authorize-seguimiento.service.js';
import { Injectable } from '@nestjs/common';
import { ListFechasEntrenamientosUseCase } from '../../../entrenamientos/application/use-cases/list-fechas-entrenamientos.use-case.js';
import { AsistenciasDomainService } from '../../domain/services/asistencias.domain-service.js';
import { PeriodoDomainService } from '../../domain/services/periodo.domain-service.js';
import type { ListAsistenciasQuery } from '../../domain/interfaces/list-asistencias-query.interface.js';
import type { AsistenciasResult } from '../results/asistencias.result.js';

@Injectable()
export class ListAsistenciasUseCase {
  constructor(
    private readonly authorizeSeguimiento: AuthorizeSeguimientoService,
    private readonly listFechas: ListFechasEntrenamientosUseCase,
  ) {}

  async execute(
    query: ListAsistenciasQuery,
    usuarioId: number,
  ): Promise<AsistenciasResult> {
    await this.authorizeSeguimiento.authorize(query.alumnoId, usuarioId);
    const periodo = PeriodoDomainService.resolver(query, 1);
    const fechas = await this.listFechas.execute(query.alumnoId, periodo);
    return AsistenciasDomainService.calcular(fechas, periodo, query.agruparPor);
  }
}
