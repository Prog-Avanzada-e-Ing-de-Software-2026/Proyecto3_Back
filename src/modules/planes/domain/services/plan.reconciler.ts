import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  exigirActor,
  exigirFechaCalendario,
  exigirMomento,
} from '../../../../common/domain/validaciones.js';
import type { ObjetivoPlan } from '../../../catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
// oxlint-disable-next-line import/no-cycle -- el día del plan declara el lado propietario de la relación.
import { DiaDelPlan } from '../entities/dia-del-plan.entity.js';
import type { Plan } from '../entities/plan.entity.js';
import type { ActualizarPlanInput } from '../interfaces/plan.input.js';
import type { HijosDelPlanRemovidos } from '../interfaces/plan-edicion.interface.js';
import { PlanValidator } from './plan.validator.js';
// oxlint-disable-next-line import/no-cycle -- el catálogo vuelve al plan a través de los entrenamientos.
import { EjercicioPlanificado } from '../value-objects/ejercicio-planificado.vo.js';
// oxlint-disable-next-line import/no-cycle -- la prescripción semanal declara el lado propietario de la relación.
import { PrescripcionSemanal } from '../value-objects/prescripcion-semanal.vo.js';

/** Un día existente que se conserva y se reescribe al aplicar la edición. */
export interface DiaReconciliado {
  dia: DiaDelPlan;
  orden: number;
  ejercicios: EjercicioPlanificado[];
}

/**
 * Resultado de reconciliar una edición: los valores ya validados y los hijos que
 * reemplazarán o saldrán del agregado. No muta el plan; `Plan.actualizar` aplica.
 */
export interface EdicionPreparada {
  objetivo: ObjetivoPlan;
  fechaDesde: string;
  fechaHasta: string;
  comentario: string | null;
  movilidad: EjercicioPlanificado[];
  core: EjercicioPlanificado[];
  diasConservados: DiaReconciliado[];
  diasNuevos: DiaDelPlan[];
  prescripcionesSemanales: PrescripcionSemanal[];
  removidos: HijosDelPlanRemovidos;
}

/**
 * Reconciliación pura de una edición del plan. Construye y valida todos los
 * hijos antes de que la raíz toque el agregado, y conserva la identidad de cada
 * `DiaDelPlan` reconciliando por `id`.
 */
export class PlanReconciler {
  static preparar(plan: Plan, datos: ActualizarPlanInput): EdicionPreparada {
    const validator = new PlanValidator();
    const actorId = exigirActor(datos.actorId);
    const momento = exigirMomento(datos.instanteDeEdicion);
    const fechaDesde = exigirFechaCalendario(datos.fechaDesde, 'FECHA_DESDE');
    const movilidad = datos.movilidad ?? [];
    const core = datos.core ?? [];
    const dias = datos.dias ?? [];
    const prescripciones = datos.prescripcionesSemanales ?? [];

    validator.validarComposicion(
      movilidad,
      core,
      dias,
      prescripciones,
      datos.cantidadSemanas,
    );

    const fechaHasta = validator.calcularFechaHasta(
      fechaDesde,
      datos.cantidadSemanas,
    );
    const comentario = validator.normalizarComentario(datos.comentario);
    const auditoria = {
      createdAt: momento,
      createdById: actorId,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    } as const;

    const nuevasMovilidad = movilidad.map((ejercicio, indice) =>
      EjercicioPlanificado.crear({
        ejercicio,
        orden: indice + 1,
        ...auditoria,
      }),
    );
    const nuevoCore = core.map((ejercicio, indice) =>
      EjercicioPlanificado.crear({
        ejercicio,
        orden: indice + 1,
        ...auditoria,
      }),
    );

    const diasActuales = plan.diasPlan
      .getItems()
      .slice()
      .sort((a, b) => a.orden - b.orden);
    const diasPorId = new Map(
      diasActuales
        .filter((dia) => dia.id !== undefined)
        .map((dia) => [dia.id, dia]),
    );
    const idsUsados = new Set<number>();
    const diasConservados: DiaReconciliado[] = [];
    const diasNuevos: DiaDelPlan[] = [];

    dias.forEach((dia, indice) => {
      const orden = indice + 1;
      if (dia.id !== undefined) {
        const existente = diasPorId.get(dia.id);
        if (existente === undefined) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'DIA_NO_PERTENECE_AL_PLAN',
            'El día indicado no pertenece al plan.',
          );
        }
        if (idsUsados.has(dia.id)) {
          throw new ErrorSemantico(
            'entrada_invalida',
            'DIA_REPETIDO',
            'Un día no puede repetirse en el plan.',
          );
        }
        idsUsados.add(dia.id);
        diasConservados.push({
          dia: existente,
          orden,
          ejercicios: dia.fuerza.map((ejercicio, posicion) =>
            EjercicioPlanificado.crear({
              ejercicio,
              orden: posicion + 1,
              ...auditoria,
            }),
          ),
        });
        return;
      }

      diasNuevos.push(
        DiaDelPlan.crear({
          plan,
          orden,
          fuerza: dia.fuerza,
          ...auditoria,
        }),
      );
    });

    const nuevasPrescripciones = prescripciones.map((prescripcion, indice) =>
      PrescripcionSemanal.crear({
        plan,
        nroSemana: indice + 1,
        ...prescripcion,
        ...auditoria,
      }),
    );

    const removidos: HijosDelPlanRemovidos = {
      ejercicios: [
        ...plan.movilidad.getItems(),
        ...plan.core.getItems(),
        ...diasConservados.flatMap(({ dia }) => dia.ejercicios.getItems()),
      ],
      dias: diasActuales.filter((dia) => !idsUsados.has(dia.id)),
      prescripcionesSemanales: [...plan.prescripcionesSemanales.getItems()],
    };
    for (const dia of removidos.dias) {
      removidos.ejercicios.push(...dia.ejercicios.getItems());
    }

    return {
      objetivo: datos.objetivo,
      fechaDesde,
      fechaHasta,
      comentario,
      movilidad: nuevasMovilidad,
      core: nuevoCore,
      diasConservados,
      diasNuevos,
      prescripcionesSemanales: nuevasPrescripciones,
      removidos,
    };
  }
}
