import {
  exigirActor,
  exigirFechaCalendario,
  exigirMomento,
} from '../../../../common/domain/validaciones.js';
import type { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { Plan } from '../entities/plan.entity.js';
import { DiaDelPlan } from '../entities/dia-del-plan.entity.js';
import type { CrearPlanInput } from '../interfaces/plan.input.js';
import { PlanValidator } from '../services/plan.validator.js';
import { EjercicioPlanificado } from '../value-objects/ejercicio-planificado.vo.js';
import { PrescripcionSemanal } from '../value-objects/prescripcion-semanal.vo.js';

/**
 * Único punto de construcción del agregado Plan. Concentra la coordinación de
 * las invariantes y crea los hijos con el mismo actor e instante de alta.
 */
export class PlanFactory {
  static crear(datos: CrearPlanInput): Plan {
    const validator = new PlanValidator();
    const actorId = exigirActor(datos.actorId);
    const momento = exigirMomento(datos.ahora);
    const fechaDesde = exigirFechaCalendario(datos.fechaDesde, 'FECHA_DESDE');

    validator.validarDuracion(datos.cantidadSemanas);
    const dias = datos.dias ?? [];
    validator.validarDias(dias);
    const movilidad = datos.movilidad ?? [];
    const core = datos.core ?? [];
    validator.validarBloques(movilidad, core, dias);
    validator.validarEjerciciosRepetidos(movilidad, core, dias);

    const prescripciones = datos.prescripcionesSemanales ?? [];
    validator.validarCantidadPrescripciones(
      prescripciones,
      datos.cantidadSemanas,
    );

    const plan = new Plan();
    plan.alumno = datos.alumno;
    plan.profesor = datos.profesor;
    plan.objetivo = datos.objetivo;
    plan.fechaDesde = fechaDesde;
    plan.fechaHasta = validator.calcularFechaHasta(
      fechaDesde,
      datos.cantidadSemanas,
    );
    plan.fechaRegistro = momento;
    plan.comentario = validator.normalizarComentario(datos.comentario);
    plan.createdAt = momento;
    plan.createdById = actorId;

    const auditoria = {
      createdAt: momento,
      createdById: actorId,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    };

    const crearEjercicio = (ejercicio: Ejercicio, orden: number) =>
      EjercicioPlanificado.crear({ ejercicio, orden, ...auditoria });

    plan.movilidad.add(
      movilidad.map((ejercicio, indice) =>
        crearEjercicio(ejercicio, indice + 1),
      ),
    );
    plan.core.add(
      core.map((ejercicio, indice) => crearEjercicio(ejercicio, indice + 1)),
    );

    dias.forEach((dia, indice) => {
      plan.diasPlan.add(
        DiaDelPlan.crear({
          plan,
          orden: indice + 1,
          fuerza: dia.fuerza,
          ...auditoria,
        }),
      );
    });

    prescripciones.forEach((prescripcion, indice) => {
      plan.prescripcionesSemanales.add(
        PrescripcionSemanal.crear({
          plan,
          nroSemana: indice + 1,
          ...prescripcion,
          ...auditoria,
        }),
      );
    });

    return plan;
  }
}
