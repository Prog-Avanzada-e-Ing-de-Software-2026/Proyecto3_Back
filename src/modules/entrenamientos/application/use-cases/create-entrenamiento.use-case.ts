import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from '../../../alumnos/application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { FindPlanVigenteByAlumnoIdUseCase } from '../../../planes/application/use-cases/find-plan-vigente-by-alumno-id.use-case.js';
import { EntrenamientoFactory } from '../../domain/factories/entrenamiento.factory.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { CreateEntrenamientoDto } from '../../presentation/dto/create-entrenamiento.dto.js';
import { toEntrenamientoResumen } from '../mappers/entrenamiento-lectura.mapper.js';
import type { EntrenamientoResumenResult } from '../results/entrenamiento-resumen.result.js';

@Injectable()
export class CreateEntrenamientoUseCase {
  constructor(
    private readonly findAlumno: FindAlumnoActivoByUsuarioIdUseCase,
    private readonly findPlanVigente: FindPlanVigenteByAlumnoIdUseCase,
    private readonly findEjercicios: FindEjerciciosByIdsUseCase,
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  async execute(
    dto: CreateEntrenamientoDto,
    usuarioId: number,
  ): Promise<EntrenamientoResumenResult> {
    const factory = new EntrenamientoFactory();
    const alumno = await this.findAlumno.execute(usuarioId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_ACTIVO_REQUERIDO',
        'El registro requiere un perfil de alumno activo.',
      );
    }

    const plan = await this.findPlanVigente.execute(
      alumno.id,
      factory.fechaArgentina,
    );
    // La consulta pide cada ID una vez. El agregado recibe la lista original
    // para conservar las series de cada entrada y detectar ejercicios repetidos.
    const ids = [
      ...new Set(dto.ejercicios.map(({ ejercicioId }) => ejercicioId)),
    ];
    const catalogo = await this.findEjercicios.execute(ids);
    const porId = new Map(
      catalogo.map((ejercicio) => [ejercicio.id, ejercicio]),
    );
    // El catálogo devuelve los ejercicios disponibles. El alta de entrenamiento
    // traduce un ID faltante al error de su contrato HTTP.
    const ejercicios = dto.ejercicios.map(({ ejercicioId, series }) => {
      const ejercicio = porId.get(ejercicioId);
      if (ejercicio === undefined) {
        throw new ErrorSemantico(
          'no_encontrado',
          'EJERCICIO_NO_ENCONTRADO',
          'El ejercicio no está disponible.',
        );
      }
      return { ejercicio, series }; //se asocia el ejercicio ya cargado con sus series para el entrenamiento
    });

    const entrenamiento = factory.crear({
      alumno,
      plan,
      ejercicios,
      comentario: dto.comentario,
    });

    const { fecha } = entrenamiento;
    entrenamiento.createdAt = fecha;
    entrenamiento.createdById = usuarioId;
    for (const realizado of entrenamiento.ejerciciosRealizados) {
      realizado.createdAt = fecha;
      realizado.createdById = usuarioId;
      for (const serie of realizado.series) {
        serie.createdAt = fecha;
        serie.createdById = usuarioId;
      }
    }

    await this.entrenamientos.saveEntrenamiento(entrenamiento);

    return toEntrenamientoResumen(entrenamiento);
  }
}
