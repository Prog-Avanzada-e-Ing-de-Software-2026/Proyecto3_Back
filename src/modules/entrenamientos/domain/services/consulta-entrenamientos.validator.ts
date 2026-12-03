import { Injectable } from '@nestjs/common';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';

@Injectable()
export class ConsultaEntrenamientosValidator {
  asegurarPuedeConsultar(actor: ActorConPerfil, titular: Alumno | null): void {
    if (!titular?.estaActivo()) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_ACTIVO_REQUERIDO',
        'El historial requiere un perfil de alumno activo.',
      );
    }
    const autorizado =
      actor.tipo === 'alumno'
        ? actor.id === titular.id
        : actor.id === titular.profesorAsignado?.id;
    if (!autorizado) {
      const mensaje =
        actor.tipo === 'alumno'
          ? 'Solo podés consultar tus propios entrenamientos.'
          : 'Solo podés consultar los entrenamientos de tus alumnos asignados.';
      throw new ErrorSemantico('prohibido', 'ENTRENAMIENTO_AJENO', mensaje);
    }
  }
}
