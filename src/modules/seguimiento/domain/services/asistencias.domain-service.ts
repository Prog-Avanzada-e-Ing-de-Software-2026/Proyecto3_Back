import { fechaHoyArgentina } from '../../../../common/domain/tiempo/fecha-hoy-argentina.js';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { Agrupamiento } from '../interfaces/filtros-periodo.interface.js';
import { PeriodoDomainService } from './periodo.domain-service.js';

export class AsistenciasDomainService {
  static calcular(fechas: Date[], periodo: Periodo, modo: Agrupamiento) {
    if (modo === 'ninguno') return { fechas };

    // Se conserva una entrada por entrenamiento, aunque varios caigan en el mismo día argentino.
    const dias = fechas.map(fechaHoyArgentina);
    const agrupacion = [];
    let indice = 0;
    let desde = periodo.desde;

    while (desde <= periodo.hasta) {
      const fin = PeriodoDomainService.finIntervalo(desde, modo);
      // El último intervalo puede terminar antes del domingo o del cierre del mes.
      const hasta = fin > periodo.hasta ? periodo.hasta : fin;

      // La consulta entrega fechas ordenadas. El índice queda en la primera sesión pendiente.
      const inicio = indice;
      while (indice < dias.length && dias[indice] <= hasta) indice++;

      // El avance del índice cuenta las sesiones del intervalo, incluso cuando es cero.
      agrupacion.push({ desde, hasta, cantidad: indice - inicio });
      if (hasta === periodo.hasta) break;
      desde = PeriodoDomainService.siguienteDia(hasta);
    }
    return { fechas, agrupacion };
  }
}
