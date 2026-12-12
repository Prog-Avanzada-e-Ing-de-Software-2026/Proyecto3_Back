import type { SerieParaSeguimiento } from '../interfaces/serie-para-seguimiento.interface.js';

export class MejorSerieDomainService {
  static seleccionar(series: readonly SerieParaSeguimiento[]) {
    let mejor: SerieParaSeguimiento | undefined;
    for (const serie of series) {
      if (this.esMejor(serie, mejor)) mejor = serie;
    }
    return mejor ?? null;
  }

  /**
   * Devuelve una serie ganadora por cada clave, en el orden en que aparecen
   * las claves por primera vez. Para obtener una evolución cronológica,
   * las series deben llegar ordenadas por fecha de entrenamiento.
   *
   * @param clave Función que recibe una serie y devuelve el identificador
   * de su grupo. Solo se comparan entre sí las series con la misma clave.
   */
  static seleccionarPorGrupo(
    series: readonly SerieParaSeguimiento[],
    clave: (serie: SerieParaSeguimiento) => string | number,
  ) {
    const grupos = new Map<string | number, SerieParaSeguimiento>();
    for (const serie of series) {
      // El llamador decide qué identifica al grupo, por ejemplo un entrenamiento o una semana.
      const grupo = clave(serie);
      // La primera serie abre el grupo. Las siguientes solo reemplazan a la ganadora si la superan.
      if (this.esMejor(serie, grupos.get(grupo))) grupos.set(grupo, serie);
    }
    // Map conserva la posición de cada grupo aunque cambie su ganadora.
    return Array.from(grupos.values());
  }

  private static esMejor(
    candidata: SerieParaSeguimiento,
    actual?: SerieParaSeguimiento,
  ) {
    if (!actual) return true;

    // El peso ausente equivale a cero para comparar. La serie conserva el peso registrado.
    const pesoCandidata = candidata.peso ?? 0;
    const pesoActual = actual.peso ?? 0;
    if (pesoCandidata !== pesoActual) return pesoCandidata > pesoActual;

    // La cantidad desempata cargas iguales y decide también en ejercicios sin peso.
    if (candidata.cantidad !== actual.cantidad)
      return candidata.cantidad > actual.cantidad;

    const fechaCandidata = candidata.fecha.getTime();
    const fechaActual = actual.fecha.getTime();
    if (fechaCandidata !== fechaActual) return fechaCandidata < fechaActual;

    // Las series del mismo entrenamiento comparten instante. El menor ID estabiliza la selección cuando el desempeño es idéntico.
    return candidata.serieId < actual.serieId;
  }
}
