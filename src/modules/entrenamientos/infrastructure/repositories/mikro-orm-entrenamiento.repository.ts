import { raw, TransactionContext } from '@mikro-orm/core';
import type { PeriodoEntrenamientos } from '../../domain/interfaces/periodo-entrenamientos.interface.js';
import type { SerieEntrenamiento } from '../../domain/interfaces/serie-entrenamiento.interface.js';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { InjectRepository } from '@mikro-orm/nestjs';
import { type EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import type { IEntrenamientoRepository } from '../../domain/interfaces/entrenamiento.repository.interface.js';
import type { ListEntrenamientosQuery } from '../../domain/interfaces/list-entrenamientos-query.interface.js';
import { Entrenamiento } from '../../domain/entities/entrenamiento.entity.js';
import { EjercicioRealizado } from '../../domain/entities/ejercicio-realizado.entity.js';

@Injectable()
export class MikroOrmEntrenamientoRepository implements IEntrenamientoRepository {
  constructor(
    @InjectRepository(Entrenamiento)
    private readonly entrenamientos: EntityRepository<Entrenamiento>,
  ) {}

  @Transactional({
    context: (self: MikroOrmEntrenamientoRepository) => self.entrenamientos,
  })
  async saveEntrenamiento(entrenamiento: Entrenamiento): Promise<void> {
    this.validateSeriesForStorage(entrenamiento);

    const em =
      TransactionContext.getEntityManager() ??
      this.entrenamientos.getEntityManager();
    em.persist(entrenamiento);
    await em.flush();
  }

  private validateSeriesForStorage(entrenamiento: Entrenamiento): void {
    // Las columnas integer y numeric(6,2) pueden desbordar o redondear.
    for (const realizado of entrenamiento.ejerciciosRealizados) {
      for (const { cantidad, peso } of realizado.series) {
        if (cantidad > 2_147_483_647) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'CANTIDAD_SERIE_INVALIDA',
            'La cantidad supera el máximo admitido de 2147483647.',
          );
        }
        if (
          peso !== null &&
          (peso > 9999.99 || Number(peso.toFixed(2)) !== peso)
        ) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'PESO_SERIE_INVALIDO',
            'El peso debe ser menor o igual a 9999,99 y tener hasta dos decimales.',
          );
        }
      }
    }
  }

  private buildConsultaAlumno(
    alumnoId: number,
    query: Partial<PeriodoEntrenamientos> = {},
  ) {
    const builder = this.entrenamientos
      .createQueryBuilder('e')
      .where({ alumno: alumnoId, deletedAt: null });

    if (query.desde) {
      // Se convierte la fecha del filtro a medianoche argentina para comparar contra el timestamp guardado.
      builder.andWhere(
        "e.fecha >= (?::date::timestamp at time zone 'America/Argentina/Buenos_Aires')",
        [query.desde],
      );
    }
    if (query.hasta) {
      // Excluir el inicio del día siguiente incluye incluso las fracciones de segundo del último día.
      builder.andWhere(
        "e.fecha < ((?::date + 1)::timestamp at time zone 'America/Argentina/Buenos_Aires')",
        [query.hasta],
      );
    }

    return builder;
  }

  async findFechasEntrenamientos(
    alumnoId: number,
    periodo: PeriodoEntrenamientos,
  ) {
    const filas = await this.buildConsultaAlumno(alumnoId, periodo)
      .select('e.fecha')
      .orderBy({ fecha: 'asc', id: 'asc' })
      .execute<{ fecha: string }[]>('all', false);
    return filas.map((fila) => new Date(fila.fecha));
  }

  async findSeriesEjercicio(
    alumnoId: number,
    ejercicioId: number,
    periodo?: PeriodoEntrenamientos,
  ) {
    const filas = await this.buildConsultaAlumno(alumnoId, periodo)
      .innerJoin('e.ejerciciosRealizados', 'er', {
        ejercicio: ejercicioId,
        deletedAt: null,
      })
      .innerJoin('er.series', 's', { deletedAt: null })
      .select([
        raw('??', ['e.id']).as('entrenamientoId'),
        'e.fecha',
        raw('??', ['s.id']).as('serieId'),
        's.cantidad',
        raw('??::float8', ['s.peso']).as('peso'),
      ])
      .orderBy({ 'e.fecha': 'asc', 'e.id': 'asc', 's.id': 'asc' })
      .execute<(Omit<SerieEntrenamiento, 'fecha'> & { fecha: string })[]>(
        'all',
        false,
      );
    return filas.map((fila) => ({ ...fila, fecha: new Date(fila.fecha) }));
  }

  async findHistorial(
    alumnoId: number,
    query: ListEntrenamientosQuery,
  ): Promise<{ items: Entrenamiento[]; total: number }> {
    const builder = this.buildConsultaAlumno(alumnoId, query)
      .select('*')
      .innerJoinAndSelect('e.plan', 'plan')
      .orderBy({ fecha: 'desc', id: 'desc' });
    const paginada = PaginationQueryHelper.applyPagination(builder, query);
    // MikroORM obtiene la página y cuenta todas las coincidencias del filtro.
    const [items, total] = await paginada.getResultAndCount();
    return { items, total };
  }

  async findDetalle(id: number): Promise<Entrenamiento | null> {
    // El id identifica el entrenamiento. Se carga el alumno con su asignación para que el caso de uso autorice el detalle.
    // Las uniones opcionales conservan el entrenamiento si no hay ejercicios, series o profesor asignado.
    return this.entrenamientos
      .createQueryBuilder('e')
      .select('*')
      .innerJoinAndSelect('e.plan', 'plan')
      .innerJoinAndSelect('e.alumno', 'alumno')
      .leftJoinAndSelect('alumno.profesorAsignado', 'profesor')
      .leftJoinAndSelect('e.ejerciciosRealizados', 'er', { deletedAt: null })
      .leftJoinAndSelect('er.ejercicio', 'ejercicio')
      .leftJoinAndSelect('ejercicio.categoria', 'categoria')
      .leftJoinAndSelect('er.series', 's', { deletedAt: null })
      .where({ id, deletedAt: null })
      .orderBy({ ejerciciosRealizados: { id: 'asc', series: { id: 'asc' } } })
      .getSingleResult();
  }

  async findUltimoEjercicioRealizado(
    alumnoId: number,
    ejercicioId: number,
  ): Promise<EjercicioRealizado | null> {
    const realizados = this.entrenamientos
      .getEntityManager()
      .getRepository(EjercicioRealizado);
    // Restringir por alumno y ejercicio antes de ordenar garantiza que el límite elija su última ejecución.
    const ultimo = await realizados
      .createQueryBuilder('er')
      .select('er.id')
      .innerJoin('er.entrenamiento', 'e')
      .where({
        ejercicio: ejercicioId,
        deletedAt: null,
        entrenamiento: { alumno: alumnoId, deletedAt: null },
      })
      .orderBy({ entrenamiento: { fecha: 'desc', id: 'desc' } })
      .limit(1)
      .execute<{ id: number }>('get', false);
    if (!ultimo) return null;

    // Cargar las series aparte evita que el límite de una ejecución recorte sus series.
    return realizados.findOne(ultimo.id, {
      populate: ['entrenamiento', 'series'],
      orderBy: { series: { id: 'asc' } },
    });
  }
}
