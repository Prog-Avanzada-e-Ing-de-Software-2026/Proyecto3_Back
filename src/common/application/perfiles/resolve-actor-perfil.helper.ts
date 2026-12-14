import { Injectable } from '@nestjs/common';
import { FindAlumnoActivoByUsuarioIdUseCase } from '../../../modules/alumnos/application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../modules/profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import type { ActorConPerfil } from '../../domain/perfiles/actor-con-perfil.type.js';
import { ErrorSemantico } from '../../domain/errors/error-semantico.js';

/** Convierte el Usuario de la sesión en el perfil activo con el que se autoriza la consulta. */
@Injectable()
export class ResolveActorPerfilHelper {
  constructor(
    private readonly findAlumno: FindAlumnoActivoByUsuarioIdUseCase,
    private readonly findProfesor: FindProfesorActivoByUsuarioIdUseCase,
  ) {}

  async resolve(usuarioId: number): Promise<ActorConPerfil> {
    const alumno = await this.findAlumno.execute(usuarioId);
    if (alumno) return { tipo: 'alumno', id: alumno.id };

    const profesor = await this.findProfesor.execute(usuarioId);
    if (profesor) return { tipo: 'profesor', id: profesor.id };

    throw new ErrorSemantico(
      'prohibido',
      'ALUMNO_ACTIVO_REQUERIDO',
      'La consulta requiere un perfil activo de alumno o profesor.',
    );
  }
}
