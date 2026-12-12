import { Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { FindEjercicioByIdUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicio-by-id.use-case.js';
import { ListSeriesEjercicioUseCase } from '../../../entrenamientos/application/use-cases/list-series-ejercicio.use-case.js';
import { toMejorSerie } from '../mappers/mejor-serie.mapper.js';
import { EvolucionDomainService } from '../../domain/services/evolucion.domain-service.js';
import { PeriodoDomainService } from '../../domain/services/periodo.domain-service.js';
import type { GetEvolucionQuery } from '../../domain/interfaces/get-evolucion-query.interface.js';
import type { EvolucionResult } from '../results/evolucion.result.js';

@Injectable()
export class GetEvolucionUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly findEjercicio: FindEjercicioByIdUseCase,
    private readonly listSeries: ListSeriesEjercicioUseCase,
  ) {}

  async execute(
    query: GetEvolucionQuery,
    usuarioId: number,
  ): Promise<EvolucionResult> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const titular = await this.findAlumno.execute(query.alumnoId);
    if (!titular?.puedeSerConsultadoPor(actor))
      throw new ErrorSemantico(
        'prohibido',
        'SEGUIMIENTO_AJENO',
        'Solo podés consultar tu seguimiento o el de tus alumnos asignados.',
      );
    const periodo = PeriodoDomainService.resolver(query, 6);
    const ejercicio = await this.findEjercicio.execute(query.ejercicioId);
    if (!ejercicio)
      throw new ErrorSemantico(
        'no_encontrado',
        'EJERCICIO_NO_ENCONTRADO',
        'El ejercicio solicitado no está disponible.',
      );
    const datos = await this.listSeries.execute(
      query.alumnoId,
      ejercicio.id,
      periodo,
    );
    const { series, primera, ultima } = EvolucionDomainService.calcular(
      datos,
      query.agruparPor,
      periodo,
    );
    return {
      series: series.map((serie) =>
        serie.intervalo
          ? { ...toMejorSerie(serie), intervalo: serie.intervalo }
          : toMejorSerie(serie),
      ),
      primera: primera && toMejorSerie(primera),
      ultima: ultima && toMejorSerie(ultima),
    };
  }
}
