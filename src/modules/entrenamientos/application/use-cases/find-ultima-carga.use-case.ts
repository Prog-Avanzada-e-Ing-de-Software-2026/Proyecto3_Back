import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from '../../../alumnos/application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { FindEjercicioByIdUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicio-by-id.use-case.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { toUltimaCarga } from '../mappers/entrenamiento-lectura.mapper.js';
import type { UltimaCargaResult } from '../results/ultima-carga.result.js';

@Injectable()
export class FindUltimaCargaUseCase {
  constructor(
    private readonly findAlumno: FindAlumnoActivoByUsuarioIdUseCase,
    private readonly findEjercicio: FindEjercicioByIdUseCase,
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
  ) {}

  async execute(
    ejercicioId: number,
    usuarioId: number,
  ): Promise<{ ultimaCarga: UltimaCargaResult | null }> {
    const alumno = await this.findAlumno.execute(usuarioId);
    if (!alumno) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_ACTIVO_REQUERIDO',
        'La consulta requiere un perfil de alumno activo.',
      );
    }

    const ejercicio = await this.findEjercicio.execute(ejercicioId);
    if (!ejercicio) {
      throw new ErrorSemantico(
        'no_encontrado',
        'EJERCICIO_NO_ENCONTRADO',
        'El ejercicio solicitado no está disponible.',
      );
    }

    const realizado = await this.entrenamientos.findUltimoEjercicioRealizado(
      alumno.id,
      ejercicio.id,
    );
    return { ultimaCarga: realizado ? toUltimaCarga(realizado) : null };
  }
}
