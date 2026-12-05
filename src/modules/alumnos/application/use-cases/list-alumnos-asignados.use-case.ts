import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { mapPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { ALUMNOS_ASIGNADOS_READER } from '../../alumnos.repository-tokens.js';
import type { ListAlumnosAsignadosDto } from '../../presentation/dto/list-alumnos-asignados.dto.js';
import { toAlumnoAsignado } from '../mappers/alumno-asignado.mapper.js';
import type { AlumnoAsignadoResult } from '../results/alumno-asignado.result.js';
import type { IAlumnosAsignadosReader } from './alumnos-asignados.query.interface.js';

/**
 * Lista los alumnos activos asignados al profesor autenticado.
 *
 * El profesor se resuelve desde su perfil activo: el listado nunca acepta un
 * identificador de profesor por parámetro, así un profesor no puede consultar
 * los alumnos de otro.
 */
@Injectable()
export class ListAlumnosAsignadosUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    @Inject(ALUMNOS_ASIGNADOS_READER)
    private readonly alumnos: IAlumnosAsignadosReader,
  ) {}

  async execute(
    dto: ListAlumnosAsignadosDto,
    actorId: number,
  ): Promise<Page<AlumnoAsignadoResult>> {
    const profesor = await this.profesorActivo.execute(actorId);

    if (profesor === null) {
      throw new ErrorSemantico(
        'prohibido',
        'PROFESOR_NO_ACTIVO',
        'La operación requiere un perfil de profesor activo.',
      );
    }

    const page = await this.alumnos.listar({
      profesorId: profesor.id,
      nombre: dto.nombre,
      incluirInactivos: dto.incluirInactivos === 'true',
      page: dto.page,
      limit: dto.limit,
    });

    return mapPage(page, toAlumnoAsignado);
  }
}
