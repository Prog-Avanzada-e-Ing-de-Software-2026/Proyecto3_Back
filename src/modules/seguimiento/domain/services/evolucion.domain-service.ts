import { fechaHoyArgentina } from '../../../../common/domain/tiempo/fecha-hoy-argentina.js';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { SerieParaSeguimiento } from '../interfaces/serie-para-seguimiento.interface.js';
import type { Agrupamiento } from '../interfaces/filtros-periodo.interface.js';
import { MejorSerieDomainService } from './mejor-serie.domain-service.js';
import { PeriodoDomainService } from './periodo.domain-service.js';

export class EvolucionDomainService {
  static calcular(
    datos: readonly SerieParaSeguimiento[],
    modo: Agrupamiento,
    periodo: Periodo,
  ): {
    series: (SerieParaSeguimiento & { intervalo?: Periodo })[];
    primera: SerieParaSeguimiento | null;
    ultima: SerieParaSeguimiento | null;
  } {
    // De todas las series del ejercicio obtenemos una serie por entrenamiento.
    const sesiones = MejorSerieDomainService.seleccionarPorGrupo(
      datos,
      // Dos sesiones del mismo día tienen IDs distintos y compiten por separado.
      (serie) => serie.entrenamientoId,
    );

    // Tomamos los extremos antes de agrupar porque un pico intermedio puede ocultarlos en el gráfico.
    const primera = sesiones.at(0) ?? null;
    const ultima = sesiones.at(-1) ?? null;
    if (modo === 'ninguno') return { series: sesiones, primera, ultima };

    // Basta comparar las ganadoras de cada sesión porque se aplica el mismo
    // criterio de mejor serie dentro del entrenamiento y dentro del período.
    const series = MejorSerieDomainService.seleccionarPorGrupo(
      sesiones,
      (serie) => {
        const dia = fechaHoyArgentina(serie.fecha);
        // El martes y el viernes de una semana comparten el domingo como clave.
        // En la vista mensual, la clave es el último día del mes de cada serie.
        return PeriodoDomainService.finIntervalo(dia, modo);
      },
    );
    // Cada punto conserva la fecha real de la serie ganadora del intervalo.
    return {
      series: series.map((serie) => ({
        ...serie,
        intervalo: PeriodoDomainService.intervalo(
          fechaHoyArgentina(serie.fecha),
          modo,
          periodo,
        ),
      })),
      primera,
      ultima,
    };
  }
}
