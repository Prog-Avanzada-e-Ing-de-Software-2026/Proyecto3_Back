import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';

/**
 * Autoriza la consulta del plan de un alumno.
 *
 * El alumno titular consulta su propio plan aunque no tenga profesor asignado;
 * el profesor solo consulta a un alumno que tenga asignado.
 */
@Injectable()
export class ConsultaPlanesValidator {
  asegurarPuedeConsultar(actor: ActorConPerfil, alumno: Alumno): void {
    if (actor.tipo === 'alumno') {
      if (actor.id !== alumno.id) {
        throw new ErrorSemantico(
          'prohibido',
          'ALUMNO_AJENO',
          'Solo podés consultar tu propio plan.',
        );
      }
      return;
    }

    if (alumno.profesorAsignado?.id !== actor.id) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_NO_ASIGNADO',
        'Solo podés consultar el plan de tus alumnos asignados.',
      );
    }
  }
}
