import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { fechaHoyArgentina } from '../../../../common/domain/tiempo/fecha-hoy-argentina.js';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { Agrupamiento } from '../interfaces/filtros-periodo.interface.js';

export class PeriodoDomainService {
  static resolver(
    filtros: Partial<Periodo>,
    meses: 1 | 6,
    hoy = fechaHoyArgentina(),
  ): Periodo {
    // Ambos valores por defecto se calculan desde hoy, incluso si se indicó un solo extremo.
    const desde = filtros.desde ?? this.restarMeses(hoy, meses);
    const hasta = filtros.hasta ?? hoy;
    if (desde > hasta) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'PERIODO_INVALIDO',
        'La fecha hasta debe ser igual o posterior a la fecha desde.',
      );
    }
    return { desde, hasta };
  }

  private static restarMeses(hoy: string, meses: number) {
    // El día argentino ya está resuelto. Operar en UTC evita que la zona del servidor lo desplace.
    const fecha = new Date(hoy);
    const diaOriginal = fecha.getUTCDate();
    const mesDestino = fecha.getUTCMonth() - meses;

    // El día cero del mes siguiente devuelve el último día del mes de destino.
    fecha.setUTCMonth(mesDestino + 1, 0);
    const ultimoDia = fecha.getUTCDate();
    // Por ejemplo, al retroceder un mes desde el 31 de marzo se obtiene el 28 o 29 de febrero.
    fecha.setUTCDate(Math.min(diaOriginal, ultimoDia));
    return this.fechaCalendario(fecha);
  }

  static finIntervalo(dia: string, modo: Exclude<Agrupamiento, 'ninguno'>) {
    const fecha = new Date(dia);
    if (modo === 'mes') {
      fecha.setUTCMonth(fecha.getUTCMonth() + 1, 0);
    } else {
      // El domingo vale 0. El módulo deja ese día en la misma semana y al lunes le suma seis días.
      const diasHastaDomingo = (7 - fecha.getUTCDay()) % 7;
      fecha.setUTCDate(fecha.getUTCDate() + diasHastaDomingo);
    }
    return this.fechaCalendario(fecha);
  }

  static intervalo(
    dia: string,
    modo: Exclude<Agrupamiento, 'ninguno'>,
    periodo: Periodo,
  ): Periodo {
    const inicio = new Date(dia);
    if (modo === 'mes') inicio.setUTCDate(1);
    else
      inicio.setUTCDate(inicio.getUTCDate() - ((inicio.getUTCDay() + 6) % 7));
    const desde =
      inicio < new Date(periodo.desde)
        ? periodo.desde
        : this.fechaCalendario(inicio);
    const fin = this.finIntervalo(dia, modo);
    return { desde, hasta: fin > periodo.hasta ? periodo.hasta : fin };
  }

  static siguienteDia(dia: string) {
    const fecha = new Date(dia);
    fecha.setUTCDate(fecha.getUTCDate() + 1);
    return this.fechaCalendario(fecha);
  }

  private static fechaCalendario(fecha: Date) {
    // La última semana de 9999 puede terminar fuera del rango de cuatro dígitos.
    if (fecha.getUTCFullYear() > 9999) return '9999-12-31';
    return fecha.toISOString().slice(0, 10);
  }
}
