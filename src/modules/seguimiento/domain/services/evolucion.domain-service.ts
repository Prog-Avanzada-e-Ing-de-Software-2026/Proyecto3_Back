import { fechaHoyArgentina } from '../../../../common/domain/tiempo/fecha-hoy-argentina.js';
import type { Agrupamiento } from '../interfaces/periodo.interface.js';
import type { SerieRegistrada } from '../interfaces/serie-registrada.interface.js';
import { MejorSerieDomainService } from './mejor-serie.domain-service.js';
import { PeriodoDomainService } from './periodo.domain-service.js';

export class EvolucionDomainService {
  static calcular(datos: readonly SerieRegistrada[], modo: Agrupamiento) {
    // De todas las series del ejercicio obtenemos una marca por entrenamiento.
    const sesiones = MejorSerieDomainService.seleccionarPorGrupo(
      datos,
      // Dos sesiones del mismo día tienen IDs distintos y compiten por separado.
      (serie) => serie.entrenamientoId,
    );

    // Tomamos los extremos antes de agrupar porque un pico intermedio puede ocultarlos en el gráfico.
    const primera = sesiones.at(0) ?? null;
    const ultima = sesiones.at(-1) ?? null;
    const variacion =
      primera && ultima && sesiones.length > 1
        ? this.diferencia(primera, ultima)
        : null;

    if (modo === 'ninguno')
      return { series: sesiones, primera, ultima, variacion };

    // Basta comparar las ganadoras de cada sesión porque se aplica el mismo
    // criterio de mejor serie dentro del entrenamiento y dentro del período.
    const series = MejorSerieDomainService.seleccionarPorGrupo(
      sesiones,
      (marca) => {
        const dia = fechaHoyArgentina(marca.fecha);
        // El martes y el viernes de una semana comparten el domingo como clave.
        // En la vista mensual, la clave es el último día del mes de cada marca.
        return PeriodoDomainService.finIntervalo(dia, modo);
      },
    );
    // Cada punto conserva la fecha real de la serie ganadora del intervalo.
    return { series, primera, ultima, variacion };
  }

  private static diferencia(primera: SerieRegistrada, ultima: SerieRegistrada) {
    const cantidad = ultima.cantidad - primera.cantidad;
    // Si falta una carga, solo se puede calcular la variación de cantidad.
    if (primera.peso === null || ultima.peso === null)
      return { cantidad, peso: null };

    // Redondear a centésimas conserva la precisión del peso registrado y el signo de la diferencia.
    const peso = Math.round((ultima.peso - primera.peso) * 100) / 100;
    return { cantidad, peso };
  }
}
