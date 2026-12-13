import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';

const MENSAJE_EJERCICIO_REPETIDO =
  'Un ejercicio no puede repetirse en un mismo día del plan.';

/**
 * Invariantes del agregado Plan. El factory las ejecuta antes de construir el
 * agregado; las validaciones de cada prescripción viven en su VO.
 */
export class PlanValidator {
  validarDuracion(cantidadSemanas: number): void {
    if (
      !Number.isInteger(cantidadSemanas) ||
      cantidadSemanas < 4 ||
      cantidadSemanas > 12
    ) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'DURACION_FUERA_DE_RANGO',
        'La cantidad de semanas debe estar entre 4 y 12.',
      );
    }
  }

  validarDias(dias: readonly { fuerza: readonly Ejercicio[] }[]): void {
    if (dias.length < 1 || dias.length > 5) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_DIAS_FUERA_DE_RANGO',
        'El plan debe tener entre 1 y 5 días de fuerza.',
      );
    }
  }

  validarBloques(
    movilidad: readonly Ejercicio[],
    core: readonly Ejercicio[],
    dias: readonly { fuerza: readonly Ejercicio[] }[],
  ): void {
    if (movilidad.length === 0 || core.length === 0) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_BLOQUE_VACIO',
        'Movilidad y core requieren al menos un ejercicio.',
      );
    }
    if (dias.some((dia) => dia.fuerza.length === 0)) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PLAN_BLOQUE_VACIO',
        'Cada día requiere al menos un ejercicio de fuerza.',
      );
    }
  }

  validarEjerciciosRepetidos(
    movilidad: readonly Ejercicio[],
    core: readonly Ejercicio[],
    dias: readonly { fuerza: readonly Ejercicio[] }[],
  ): void {
    const idsMovilidad = new Set<number>();
    for (const ejercicio of movilidad) {
      if (idsMovilidad.has(ejercicio.id)) {
        throw this.repetido();
      }
      idsMovilidad.add(ejercicio.id);
    }

    const idsCore = new Set<number>();
    for (const ejercicio of core) {
      if (idsCore.has(ejercicio.id) || idsMovilidad.has(ejercicio.id)) {
        throw this.repetido();
      }
      idsCore.add(ejercicio.id);
    }

    for (const dia of dias) {
      const delDia = new Set<number>([...idsMovilidad, ...idsCore]);
      for (const ejercicio of dia.fuerza) {
        if (delDia.has(ejercicio.id)) {
          throw this.repetido();
        }
        delDia.add(ejercicio.id);
      }
    }
  }

  validarCantidadPrescripciones(
    prescripciones: readonly unknown[],
    cantidadSemanas: number,
  ): void {
    if (prescripciones.length !== cantidadSemanas) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PRESCRIPCIONES_INCOMPLETAS',
        'Debe enviarse exactamente una prescripción por semana del plan.',
      );
    }
  }

  /** Coordina las invariantes de composición que comparten alta y edición. */
  validarComposicion(
    movilidad: readonly Ejercicio[],
    core: readonly Ejercicio[],
    dias: readonly { fuerza: readonly Ejercicio[] }[],
    prescripciones: readonly unknown[],
    cantidadSemanas: number,
  ): void {
    this.validarDuracion(cantidadSemanas);
    this.validarDias(dias);
    this.validarBloques(movilidad, core, dias);
    this.validarEjerciciosRepetidos(movilidad, core, dias);
    this.validarCantidadPrescripciones(prescripciones, cantidadSemanas);
  }

  calcularFechaHasta(fechaDesde: string, cantidadSemanas: number): string {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaDesde);

    if (coincidencia === null) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'FECHA_DESDE_INVALIDA',
        'La fecha de inicio no es válida.',
      );
    }

    const fecha = new Date(
      Date.UTC(
        Number(coincidencia[1]),
        Number(coincidencia[2]) - 1,
        Number(coincidencia[3]),
      ),
    );
    // El rango es inclusivo: el último día entra en el plan.
    fecha.setUTCDate(fecha.getUTCDate() + cantidadSemanas * 7 - 1);

    return fecha.toISOString().slice(0, 10);
  }

  normalizarComentario(comentario: string | null | undefined): string | null {
    const normalizado = typeof comentario === 'string' ? comentario.trim() : '';
    return normalizado.length === 0 ? null : normalizado;
  }

  private repetido(): ErrorSemantico {
    return new ErrorSemantico(
      'entrada_invalida',
      'EJERCICIO_REPETIDO_EN_DIA',
      MENSAJE_EJERCICIO_REPETIDO,
    );
  }
}
