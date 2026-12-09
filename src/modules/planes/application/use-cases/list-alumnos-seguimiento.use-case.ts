import { Inject, Injectable } from '@nestjs/common';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { clasificarAlumnoSeguimiento } from '../../domain/services/clasificar-alumno-seguimiento.js';
import { sumarDiasISO } from '../../domain/services/fecha-iso.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import type {
  AlumnosSeguimientoResult,
  ItemAlumnoSeguimiento,
} from '../results/alumnos-seguimiento.result.js';
import type { SeguimientoQueryDto } from '../../presentation/dto/seguimiento-query.dto.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';
import { toItemAlumnoSeguimiento } from '../mappers/alumno-seguimiento.mapper.js';

@Injectable()
export class ListAlumnosSeguimientoUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    @Inject(PLAN_REPOSITORY)
    private readonly planes: IPlanRepository,
  ) {}

  async execute(
    dto: SeguimientoQueryDto,
    actorId: number,
  ): Promise<AlumnosSeguimientoResult> {
    const profesor = await this.profesorActivo.execute(actorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'prohibido',
        'PROFESOR_NO_ACTIVO',
        'La operación requiere un perfil de profesor activo.',
      );
    }

    const hoy = fechaHoyArgentina();
    const fechaLimite = sumarDiasISO(hoy, dto.dias);
    const filas = await this.planes.buscarSeguimiento(profesor.id, hoy);

    const items: ItemAlumnoSeguimiento[] = [];
    for (const fila of filas) {
      const clasificacion = clasificarAlumnoSeguimiento(
        {
          fechaFinVigente: fila.fechaFinVigente,
          fechaInicioSiguientePlan: fila.fechaInicioSiguientePlan,
        },
        fechaLimite,
      );
      if (clasificacion !== null) {
        items.push(toItemAlumnoSeguimiento(fila, clasificacion));
      }
    }

    return { items };
  }
}
