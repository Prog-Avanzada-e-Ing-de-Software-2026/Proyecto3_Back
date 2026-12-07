import { InjectRepository } from '@mikro-orm/nestjs';
import { type EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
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

  async findHistorial(
    alumnoId: number,
    query: ListEntrenamientosQuery,
  ): Promise<{ items: Entrenamiento[]; total: number }> {
    // El listado carga el plan asociado. El id desempata fechas iguales para mantener estable la paginación.
    const builder = this.entrenamientos
      .createQueryBuilder('e')
      .select('*')
      .innerJoinAndSelect('e.plan', 'plan')
      .where({ alumno: alumnoId, deletedAt: null })
      .orderBy({ fecha: 'desc', id: 'desc' });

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

  async existsByPlan(planId: number): Promise<boolean> {
    const entrenamiento = await this.entrenamientos.findOne(
      { plan: planId },
      { fields: ['id'] },
    );
    return entrenamiento !== null;
  }
}
