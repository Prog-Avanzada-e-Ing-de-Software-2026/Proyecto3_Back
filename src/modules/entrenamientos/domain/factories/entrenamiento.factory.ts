import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { fechaHoyArgentina } from '../../../../common/domain/tiempo/fecha-hoy-argentina.js';
import { EjercicioRealizado } from '../entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../entities/entrenamiento.entity.js';
import type { EntrenamientoInput } from '../interfaces/entrenamiento.input.js';
import { EntrenamientoValidator } from '../services/entrenamiento.validator.js';

export class EntrenamientoFactory {
  private readonly fechaRegistro = new Date();
  readonly fechaArgentina = fechaHoyArgentina(this.fechaRegistro);

  crear({
    alumno,
    plan,
    ejercicios,
    comentario,
  }: EntrenamientoInput): Entrenamiento {
    if (!alumno.puedeRegistrarEntrenamiento()) {
      throw new ErrorSemantico(
        'prohibido',
        'ALUMNO_ACTIVO_REQUERIDO',
        'El registro requiere un perfil de alumno activo.',
      );
    }
    if (
      plan === null ||
      plan.alumno.id !== alumno.id ||
      plan.deletedAt !== null ||
      plan.situacion(this.fechaArgentina) !== 'vigente'
    ) {
      throw new ErrorSemantico(
        'conflicto',
        'PLAN_VIGENTE_NO_ENCONTRADO',
        'El alumno no tiene un plan vigente.',
      );
    }

    EntrenamientoValidator.asegurarEjerciciosCompletos(ejercicios);

    const entrenamiento = new Entrenamiento();
    entrenamiento.alumno = alumno;
    entrenamiento.plan = plan;
    entrenamiento.fecha = new Date(this.fechaRegistro);
    entrenamiento.comentario = comentario ?? null;
    entrenamiento.ejerciciosRealizados.add(
      ejercicios.map((ejercicio) =>
        EjercicioRealizado.crear(entrenamiento, ejercicio),
      ),
    );
    return entrenamiento;
  }
}
