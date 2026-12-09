import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { mapPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import type { ListAlumnosNominaDto } from '../../presentation/dto/list-alumnos-nomina.dto.js';
import { toAlumnoNomina } from '../mappers/alumno-nomina.mapper.js';
import type { AlumnoNominaResult } from '../results/alumno-nomina.result.js';

@Injectable()
export class ListAlumnosNominaUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: IAlumnoRepository,
  ) {}

  async execute(dto: ListAlumnosNominaDto): Promise<Page<AlumnoNominaResult>> {
    const page = await this.alumnos.listAlumnosNomina({
      page: dto.page,
      limit: dto.limit,
      nombre: dto.nombre,
      activo: dto.activo === undefined ? undefined : dto.activo === 'true',
      conProfesor:
        dto.conProfesor === undefined ? undefined : dto.conProfesor === 'true',
    });
    return mapPage(page, toAlumnoNomina);
  }
}
