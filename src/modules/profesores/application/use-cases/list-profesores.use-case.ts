import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import type { ListProfesoresQuery } from '../../domain/interfaces/list-profesores.query.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import { toProfesorNomina } from '../mappers/profesor-nomina.mapper.js';
import type { ProfesorNominaResult } from '../results/profesor-nomina.result.js';

@Injectable()
export class ListProfesoresUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: IProfesorRepository,
  ) {}

  async execute(
    query: ListProfesoresQuery,
  ): Promise<Page<ProfesorNominaResult>> {
    const { items, total } = await this.profesores.listProfesores(query);
    return toPage(items.map(toProfesorNomina), total, query);
  }
}
