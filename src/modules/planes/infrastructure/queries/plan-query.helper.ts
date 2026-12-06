/**
 * Relaciones que comparten las lecturas de planes. El listado solo necesita
 * los datos de la fila; el detalle y el vigente cargan los bloques completos.
 */
export class PlanQueryHelper {
  static populateBasico(): ['alumno', 'profesor', 'objetivo'] {
    return ['alumno', 'profesor', 'objetivo'];
  }

  /** Relaciones del listado: datos de la fila y colecciones para los conteos. */
  static populateListado(): [
    'alumno',
    'profesor',
    'objetivo',
    'prescripcionesSemanales',
    'diasPlan',
  ] {
    return [
      'alumno',
      'profesor',
      'objetivo',
      'prescripcionesSemanales',
      'diasPlan',
    ];
  }

  static populateDetalle(): [
    'alumno',
    'profesor',
    'objetivo',
    'alumno.profesorAsignado',
    'movilidad.ejercicio',
    'core.ejercicio',
    'diasPlan.ejercicios.ejercicio',
    'prescripcionesSemanales',
  ] {
    return [
      ...PlanQueryHelper.populateBasico(),
      'alumno.profesorAsignado',
      'movilidad.ejercicio',
      'core.ejercicio',
      'diasPlan.ejercicios.ejercicio',
      'prescripcionesSemanales',
    ];
  }
}
