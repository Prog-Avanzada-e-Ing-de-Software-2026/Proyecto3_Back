import { Inject, Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { ListEntrenamientosQuery } from '../../domain/interfaces/list-entrenamientos-query.interface.js';
import { ConsultaEntrenamientosValidator } from '../../domain/services/consulta-entrenamientos.validator.js';
import { toEntrenamientoResumen } from '../mappers/entrenamiento-lectura.mapper.js';
import type { EntrenamientoResumenResult } from '../results/entrenamiento-resumen.result.js';

@Injectable()
export class ListEntrenamientosUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
    private readonly validator: ConsultaEntrenamientosValidator,
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  async execute(
    alumnoId: number,
    query: ListEntrenamientosQuery,
    usuarioId: number,
  ): Promise<Page<EntrenamientoResumenResult>> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const titular = await this.findAlumno.execute(alumnoId);
    this.validator.asegurarPuedeConsultar(actor, titular);

    const { items, total } = await this.entrenamientos.findHistorial(
      alumnoId,
      query,
    );
    return toPage(items.map(toEntrenamientoResumen), total, query);
  }
}
