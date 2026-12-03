import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { toPerfilAlumno } from '../mappers/perfil-alumno.mapper.js';
import type { PerfilAlumnoResult } from '../results/perfil-alumno.result.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './find-alumno-activo-by-usuario-id.use-case.js';

@Injectable()
export class ReadMiPerfilAlumnoUseCase {
  constructor(
    private readonly findAlumno: FindAlumnoActivoByUsuarioIdUseCase,
  ) {}

  async execute(usuarioId: number): Promise<PerfilAlumnoResult> {
    const alumno = await this.findAlumno.execute(usuarioId);
    if (alumno === null) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_ACTIVO_REQUERIDO',
        'La consulta requiere un perfil de alumno activo.',
      );
    }

    return toPerfilAlumno(alumno);
  }
}
