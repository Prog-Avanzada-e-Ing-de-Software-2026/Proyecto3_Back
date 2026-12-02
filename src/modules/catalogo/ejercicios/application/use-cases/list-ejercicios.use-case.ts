import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../../common/application/pagination/pagination.mapper.js';
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../../../../../common/application/storage/object-storage.interface.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import type { ListEjerciciosQuery } from '../../domain/interfaces/list-ejercicios-query.interface.js';
import { EJERCICIOS_REPOSITORY } from '../../ejercicios.repository-tokens.js';
import { toEjercicioListado } from '../mappers/ejercicio-listado.mapper.js';
import type { EjercicioListadoResult } from '../results/ejercicio-listado.result.js';

const VIGENCIA_FOTO_SEGUNDOS = 3600;

@Injectable()
export class ListEjerciciosUseCase {
  constructor(
    @Inject(EJERCICIOS_REPOSITORY)
    private readonly ejercicios: IEjerciciosRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: IObjectStorage,
  ) {}

  async execute(
    query: ListEjerciciosQuery,
  ): Promise<Page<EjercicioListadoResult>> {
    const { items, total } = await this.ejercicios.findPage(query);
    const ejerciciosListados = await Promise.all(
      items.map(async (ejercicio) => {
        const foto =
          ejercicio.foto === null
            ? null
            : await this.storage.getReadUrl(
                ejercicio.foto,
                VIGENCIA_FOTO_SEGUNDOS,
              );

        return toEjercicioListado(ejercicio, foto);
      }),
    );

    return toPage(ejerciciosListados, total, query);
  }
}
