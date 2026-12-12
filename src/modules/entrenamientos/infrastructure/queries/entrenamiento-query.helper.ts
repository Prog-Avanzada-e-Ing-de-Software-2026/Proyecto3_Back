import type { EntityRepository } from '@mikro-orm/postgresql';
import type { Periodo } from '../../../../common/domain/tiempo/periodo.interface.js';
import type { Entrenamiento } from '../../domain/entities/entrenamiento.entity.js';

export class EntrenamientoQueryHelper {
  static buildConsultaAlumno(
    entrenamientos: EntityRepository<Entrenamiento>,
    alumnoId: number,
    periodo: Partial<Periodo> = {},
  ) {
    const builder = entrenamientos
      .createQueryBuilder('e')
      .where({ alumno: alumnoId, deletedAt: null });

    if (periodo.desde) {
      // Se convierte la fecha del filtro a medianoche argentina para comparar contra el timestamp guardado.
      builder.andWhere(
        "e.fecha >= (?::date::timestamp at time zone 'America/Argentina/Buenos_Aires')",
        [periodo.desde],
      );
    }
    if (periodo.hasta) {
      // Excluir el inicio del día siguiente incluye incluso las fracciones de segundo del último día.
      builder.andWhere(
        "e.fecha < ((?::date + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires')",
        [periodo.hasta],
      );
    }

    return builder;
  }
}
