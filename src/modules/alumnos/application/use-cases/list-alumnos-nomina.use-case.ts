import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import type { ListAlumnosNominaQuery } from '../../domain/interfaces/list-alumnos-nomina.query.interface.js';
import { toAlumnoNomina } from '../mappers/alumno-nomina.mapper.js';
import type { AlumnoNominaResult } from '../results/alumno-nomina.result.js';

@Injectable()
export class ListAlumnosNominaUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: IAlumnoRepository,
  ) {}

  async execute(
    query: ListAlumnosNominaQuery,
  ): Promise<Page<AlumnoNominaResult>> {
    const { items, total } = await this.alumnos.listAlumnosNomina(query);
    return toPage(items.map(toAlumnoNomina), total, query);
  }
}
