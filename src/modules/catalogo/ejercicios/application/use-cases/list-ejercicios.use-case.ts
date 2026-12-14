import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../../common/application/pagination/pagination.mapper.js';
import { ResolveFotoUrl } from '../../../../../common/application/storage/resolve-foto-url.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import type { ListEjerciciosQuery } from '../../domain/interfaces/list-ejercicios-query.interface.js';
import { EJERCICIOS_REPOSITORY } from '../../ejercicios.repository-tokens.js';
import { toEjercicioListado } from '../mappers/ejercicio-listado.mapper.js';
import type { EjercicioListadoResult } from '../results/ejercicio-listado.result.js';

@Injectable()
export class ListEjerciciosUseCase {
  constructor(
    @Inject(EJERCICIOS_REPOSITORY)
    private readonly ejercicios: IEjerciciosRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    query: ListEjerciciosQuery,
  ): Promise<Page<EjercicioListadoResult>> {
    const { items, total } = await this.ejercicios.findPage(query);
    const ejerciciosListados = await Promise.all(
      items.map(async (ejercicio) => {
        const foto = await this.fotoUrl.execute(ejercicio.foto);

        return toEjercicioListado(ejercicio, foto);
      }),
    );

    return toPage(ejerciciosListados, total, query);
  }
}
