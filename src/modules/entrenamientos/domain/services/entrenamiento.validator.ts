import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { EjercicioRealizadoInput } from '../interfaces/entrenamiento.input.js';

export class EntrenamientoValidator {
  static asegurarEjerciciosCompletos(
    ejercicios: readonly EjercicioRealizadoInput[],
  ): void {
    if (ejercicios.length === 0) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'ENTRENAMIENTO_SIN_EJERCICIOS',
        'El entrenamiento debe incluir al menos un ejercicio.',
      );
    }

    const ids = new Set<number>();
    for (const { ejercicio, series } of ejercicios) {
      if (ids.has(ejercicio.id)) {
        throw new ErrorSemantico(
          'entrada_invalida',
          'EJERCICIO_REPETIDO',
          'Un ejercicio solo puede aparecer una vez en el entrenamiento.',
        );
      }
      if (series.length === 0) {
        throw new ErrorSemantico(
          'entrada_invalida',
          'EJERCICIO_SIN_SERIES',
          'Cada ejercicio debe incluir al menos una serie.',
        );
      }
      ids.add(ejercicio.id);
    }
  }
}
