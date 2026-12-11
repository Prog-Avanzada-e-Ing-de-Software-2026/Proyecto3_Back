import { Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ListFechasEntrenamientosUseCase } from '../../../entrenamientos/application/use-cases/list-fechas-entrenamientos.use-case.js';
import { AsistenciasDomainService } from '../../domain/services/asistencias.domain-service.js';
import { PeriodoDomainService } from '../../domain/services/periodo.domain-service.js';
import type { ListAsistenciasQuery } from '../../domain/interfaces/list-asistencias-query.interface.js';
import type { AsistenciasResult } from '../results/asistencias.result.js';

@Injectable()
export class ListAsistenciasUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly listFechas: ListFechasEntrenamientosUseCase,
  ) {}

  async execute(
    query: ListAsistenciasQuery,
    usuarioId: number,
  ): Promise<AsistenciasResult> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const titular = await this.findAlumno.execute(query.alumnoId);
    if (!titular?.puedeSerConsultadoPor(actor))
      throw new ErrorSemantico(
        'prohibido',
        'SEGUIMIENTO_AJENO',
        'Solo podés consultar tu seguimiento o el de tus alumnos asignados.',
      );
    const periodo = PeriodoDomainService.resolver(query, 1);
    const fechas = await this.listFechas.execute(query.alumnoId, periodo);
    return AsistenciasDomainService.calcular(fechas, periodo, query.agruparPor);
  }
}
