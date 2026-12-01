import type { INestApplicationContext } from '@nestjs/common';
import { LockMode, MikroORM } from '@mikro-orm/postgresql';
import { Alumno } from '../modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_ROL } from '../modules/auth/domain/catalogos.js';
import { Ejercicio } from '../modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { DiaDelPlan } from '../modules/planes/domain/entities/dia-del-plan.entity.js';
import { Plan } from '../modules/planes/domain/entities/plan.entity.js';
import { EjercicioPlanificado } from '../modules/planes/domain/value-objects/ejercicio-planificado.vo.js';
import { PrescripcionSemanal } from '../modules/planes/domain/value-objects/prescripcion-semanal.vo.js';
import { ALUMNOS, PROFESORES } from './data/personas.js';
import { PLANES } from './data/planes.js';

function fechaFin(fechaDesde: string, semanas: number): string {
  const fecha = new Date(fechaDesde);
  fecha.setUTCDate(fecha.getUTCDate() + semanas * 7 - 1);
  return fecha.toISOString().slice(0, 10);
}

function audit(createdById: number, createdAt: Date) {
  return {
    createdById,
    createdAt,
    updatedById: null,
    updatedAt: null,
    deletedById: null,
    deletedAt: null,
  };
}

function coincideBloque(
  actual: readonly EjercicioPlanificado[],
  esperado: readonly Ejercicio[],
): boolean {
  return (
    actual.length === esperado.length &&
    actual.every(
      (item, index) =>
        item.deletedAt === null &&
        item.orden === index + 1 &&
        item.ejercicio.id === esperado[index]?.id,
    )
  );
}

export async function runPlanes(app: INestApplicationContext): Promise<void> {
  await app.get(MikroORM).em.transactional(async (em) => {
    // Bloquear las raíces en el mismo orden serializa las ejecuciones del seed.
    const alumnos = await em.find(
      Alumno,
      {
        numeroDocumento: { $in: PLANES.map((dato) => dato.alumnoDocumento) },
      },
      { orderBy: { id: 'asc' }, lockMode: LockMode.PESSIMISTIC_WRITE },
    );
    if (alumnos.length !== PLANES.length) {
      throw new Error(
        'Falta un alumno activo de la selección; revise yarn db:seed personas.',
      );
    }
    await em.populate(
      alumnos,
      ['usuario.rol', 'profesorAsignado.usuario.rol'],
      { filters: false },
    );

    for (const dato of PLANES) {
      const alumno = alumnos.find(
        (fila) => fila.numeroDocumento === dato.alumnoDocumento,
      );
      const alumnoInicial = ALUMNOS.find(
        (fila) => fila.numeroDocumento === dato.alumnoDocumento,
      );
      const profesorInicial = PROFESORES.find(
        (fila) => fila.numeroDocumento === alumnoInicial?.profesorDocumento,
      );
      const profesor = alumno?.profesorAsignado;
      if (
        !alumno ||
        !alumno.estaActivo() ||
        !alumno.usuario.estaActivo() ||
        !alumno.usuario.rol.estaActivo() ||
        alumno.usuario.rol.nombre !== NOMBRES_ROL.ALUMNO ||
        alumno.usuario.email !== alumnoInicial?.email ||
        !profesor ||
        !profesor.estaActivo() ||
        profesor.deletedAt !== null ||
        !profesor.usuario.estaActivo() ||
        !profesor.usuario.rol.estaActivo() ||
        profesor.usuario.rol.nombre !== NOMBRES_ROL.PROFESOR ||
        profesor.numeroDocumento !== profesorInicial?.numeroDocumento ||
        profesor.usuario.email !== profesorInicial.email
      ) {
        throw new Error(
          `El alumno ${dato.alumnoDocumento} no tiene la identidad o el profesor activo asignado de la selección.`,
        );
      }
      const objetivo = await em.findOne(ObjetivoPlan, {
        nombre: dato.objetivo,
      });
      if (!objetivo)
        throw new Error(`Falta el objetivo activo "${dato.objetivo}".`);
      const nombres = [...dato.movilidad, ...dato.core, ...dato.fuerza.flat()];
      const ejercicios = await em.find(Ejercicio, { nombre: { $in: nombres } });
      const resolve = (bloque: readonly string[]) =>
        bloque.map((nombre) => {
          const ejercicio = ejercicios.find((fila) => fila.nombre === nombre);
          if (!ejercicio)
            throw new Error(`Falta el ejercicio activo "${nombre}".`);
          return ejercicio;
        });
      const movilidad = resolve(dato.movilidad);
      const core = resolve(dato.core);
      const fuerza = dato.fuerza.map(resolve);
      const prescripciones = dato.cantidades.map((cantidadObjetivo, index) => ({
        nroSemana: index + 1,
        series: 3,
        cantidadObjetivo,
        rir: 2,
        segundosDeDescanso: 90,
      }));
      const fechaHasta = fechaFin(dato.fechaDesde, prescripciones.length);
      const historial = await em.find(
        Plan,
        { alumno },
        { filters: false, orderBy: { numeroPlan: 'desc' } },
      );
      const coincidePeriodo = historial.find(
        (plan) =>
          plan.fechaDesde === dato.fechaDesde && plan.fechaHasta === fechaHasta,
      );
      if (
        historial.some(
          (plan) =>
            plan !== coincidePeriodo &&
            plan.deletedAt === null &&
            plan.fechaDesde <= fechaHasta &&
            plan.fechaHasta >= dato.fechaDesde,
        )
      ) {
        throw new Error(
          `El período del plan se solapa con otro plan del alumno ${dato.alumnoDocumento}.`,
        );
      }
      if (coincidePeriodo) {
        await em.populate(
          coincidePeriodo,
          [
            'movilidad.ejercicio',
            'core.ejercicio',
            'diasPlan.ejercicios.ejercicio',
            'prescripcionesSemanales',
          ],
          { filters: false },
        );
        const dias = coincidePeriodo.diasPlan
          .getItems()
          .slice()
          .sort((a, b) => a.orden - b.orden);
        const semanas = coincidePeriodo.prescripcionesSemanales
          .getItems()
          .slice()
          .sort((a, b) => a.nroSemana - b.nroSemana);
        if (
          coincidePeriodo.deletedAt === null &&
          coincidePeriodo.profesor.id === profesor.id &&
          coincidePeriodo.objetivo.id === objetivo.id &&
          coincideBloque(coincidePeriodo.movilidad.getItems(), movilidad) &&
          coincideBloque(coincidePeriodo.core.getItems(), core) &&
          dias.length === fuerza.length &&
          fuerza.every((bloque, index) => {
            const dia = dias[index];
            return (
              dia &&
              dia.deletedAt === null &&
              dia.orden === index + 1 &&
              coincideBloque(dia.ejercicios.getItems(), bloque)
            );
          }) &&
          semanas.length === prescripciones.length &&
          prescripciones.every((esperada, index) => {
            const semana = semanas[index];
            return (
              semana &&
              semana.deletedAt === null &&
              semana.nroSemana === esperada.nroSemana &&
              semana.series === esperada.series &&
              semana.cantidadObjetivo === esperada.cantidadObjetivo &&
              semana.rir === esperada.rir &&
              semana.segundosDeDescanso === esperada.segundosDeDescanso
            );
          })
        )
          continue;
        throw new Error(
          `El período del alumno ${dato.alumnoDocumento} coincide con un plan distinto o dado de baja.`,
        );
      }

      const fechaRegistro = new Date();
      const auditoria = audit(profesor.usuario.id, fechaRegistro);
      const plan = Object.assign(new Plan(), {
        alumno,
        profesor,
        objetivo,
        fechaDesde: dato.fechaDesde,
        fechaHasta,
        fechaRegistro,
        numeroPlan: (historial[0]?.numeroPlan ?? 0) + 1,
        ...auditoria,
      });
      const crearBloque = (bloque: readonly Ejercicio[]) =>
        bloque.map((ejercicio, index) =>
          Object.assign(new EjercicioPlanificado(), {
            ejercicio,
            orden: index + 1,
            ...auditoria,
          }),
        );
      plan.movilidad.add(crearBloque(movilidad));
      plan.core.add(crearBloque(core));
      for (const [index, bloque] of fuerza.entries()) {
        const dia = Object.assign(new DiaDelPlan(), {
          plan,
          orden: index + 1,
          ...auditoria,
        });
        dia.ejercicios.add(crearBloque(bloque));
        plan.diasPlan.add(dia);
      }
      for (const datos of prescripciones) {
        plan.prescripcionesSemanales.add(
          Object.assign(new PrescripcionSemanal(), {
            plan,
            ...datos,
            ...auditoria,
          }),
        );
      }
      em.persist(plan);
    }
  });
}
