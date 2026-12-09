import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import type { ListAlumnosNominaDto } from '../../presentation/dto/list-alumnos-nomina.dto.js';
import { toAlumnoNomina } from '../mappers/alumno-nomina.mapper.js';
import type { AlumnoNominaResult } from '../results/alumno-nomina.result.js';
import { ALUMNO_NOMINA_READER } from './list-alumnos-nomina.query.interface.js';
import type {
  AlumnosNominaQuery,
  IAlumnoNominaReader,
} from './list-alumnos-nomina.query.interface.js';

@Injectable()
export class ListAlumnosNominaQuery {
  constructor(
    @Inject(ALUMNO_NOMINA_READER)
    private readonly reader: IAlumnoNominaReader,
  ) {}

  async execute(dto: ListAlumnosNominaDto): Promise<Page<AlumnoNominaResult>> {
    const criteria: AlumnosNominaQuery = {
      page: dto.page,
      limit: dto.limit,
      nombre: dto.nombre,
      activo: dto.activo === undefined ? undefined : dto.activo === 'true',
      conProfesor:
        dto.conProfesor === undefined ? undefined : dto.conProfesor === 'true',
    };
    const { items, total } = await this.reader.find(criteria);
    return toPage(items.map(toAlumnoNomina), total, criteria);
  }
}
