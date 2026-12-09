import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { toAlumnoNomina } from '../mappers/alumno-nomina.mapper.js';
import type { AlumnoNominaResult } from '../results/alumno-nomina.result.js';
import { ALUMNO_NOMINA_READER } from './alumno-nomina-reader.interface.js';
import type { IAlumnoNominaReader } from './alumno-nomina-reader.interface.js';
import type { ListAlumnosNominaQuery } from './list-alumnos-nomina.query.interface.js';

@Injectable()
export class ListAlumnosNominaUseCase {
  constructor(
    @Inject(ALUMNO_NOMINA_READER)
    private readonly reader: IAlumnoNominaReader,
  ) {}

  async execute(
    query: ListAlumnosNominaQuery,
  ): Promise<Page<AlumnoNominaResult>> {
    const { items, total } = await this.reader.find(query);
    return toPage(items.map(toAlumnoNomina), total, query);
  }
}
