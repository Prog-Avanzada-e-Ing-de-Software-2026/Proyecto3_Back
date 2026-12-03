import { MikroORM, LockMode, RequestContext } from '@mikro-orm/postgresql';
import config from '../../dist/mikro-orm.config.js';
import { Alumno } from '../../dist/modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_ROL } from '../../dist/modules/auth/domain/catalogos.js';
import { Ejercicio } from '../../dist/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../dist/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { EjercicioRealizado } from '../../dist/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../dist/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Serie } from '../../dist/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { DiaDelPlan } from '../../dist/modules/planes/domain/entities/dia-del-plan.entity.js';
import { Plan } from '../../dist/modules/planes/domain/entities/plan.entity.js';
import { EjercicioPlanificado } from '../../dist/modules/planes/domain/value-objects/ejercicio-planificado.vo.js';
import { PrescripcionSemanal } from '../../dist/modules/planes/domain/value-objects/prescripcion-semanal.vo.js';
import { ALUMNOS } from '../../dist/seeder/data/personas.js';
import { PLANES } from '../../dist/seeder/data/planes.js';

const plantilla = PLANES.find(
  ({ alumnoDocumento }) => alumnoDocumento === '99100001',
);
const fechasPorDocumento = {
  99100001: [
    '2026-05-27T18:00:00',
    '2026-05-29T18:00:00',
    '2026-05-31T23:59:59.999',
    '2026-06-01T00:00:00',
    '2026-06-01T23:59:59.999',
    '2026-06-02T00:00:00',
    '2026-06-05T18:00:00',
    '2026-06-10T18:00:00',
    '2026-06-19T18:00:00',
    '2026-07-01T18:00:00',
    '2026-07-02T18:00:00',
    '2026-07-03T18:00:00',
  ],
  99100002: ['2026-07-01T16:00:00', '2026-07-04T18:00:00'],
};
const periodos = [
  { fechaDesde: '2026-05-25', fechaHasta: '2026-06-21' },
  { fechaDesde: '2026-06-22', fechaHasta: '2026-07-19' },
];
const casos = Object.entries(fechasPorDocumento).map(([documento, fechas]) => ({
  persona: ALUMNOS.find(({ numeroDocumento }) => numeroDocumento === documento),
  fechas,
}));
const instanteCarga = new Date();
const auditoria = (usuario) => ({
  createdAt: instanteCarga,
  createdById: usuario.id,
});

async function cargar(em) {
  const nombres = [
    ...plantilla.movilidad,
    ...plantilla.core,
    ...plantilla.fuerza.flat(),
  ];
  const ejercicios = await em.find(Ejercicio, { nombre: { $in: nombres } });
  const porNombre = new Map(
    ejercicios.map((ejercicio) => [ejercicio.nombre, ejercicio]),
  );
  const objetivo = await em.findOne(ObjetivoPlan, {
    nombre: plantilla.objetivo,
  });
  if (!objetivo || nombres.some((nombre) => !porNombre.has(nombre))) {
    throw new Error(
      'Faltan referencias activas del catálogo. Ejecutá el seed catalogo.',
    );
  }

  const alumnos = await em.find(
    Alumno,
    {
      numeroDocumento: {
        $in: casos.map(({ persona }) => persona.numeroDocumento),
      },
    },
    { lockMode: LockMode.PESSIMISTIC_WRITE, orderBy: { id: 'asc' } },
  );
  await em.populate(alumnos, ['usuario.rol', 'profesorAsignado.usuario.rol'], {
    filters: false,
  });

  const resultados = [];
  for (const { persona, fechas } of casos) {
    const alumno = alumnos.find(
      ({ numeroDocumento }) => numeroDocumento === persona.numeroDocumento,
    );
    const profesor = alumno?.profesorAsignado;
    if (
      !alumno?.estaActivo() ||
      !identidadActiva(alumno.usuario, NOMBRES_ROL.ALUMNO) ||
      alumno.usuario.email !== persona.email ||
      profesor?.estaActivo() !== true ||
      profesor.deletedAt !== null ||
      !identidadActiva(profesor.usuario, NOMBRES_ROL.PROFESOR)
    ) {
      throw new Error(
        `Falta el alumno activo ${persona.numeroDocumento} o su profesor asignado. Revisá el seed personas.`,
      );
    }

    const planes = await em.find(
      Plan,
      { alumno },
      {
        filters: false,
        orderBy: { numeroPlan: 'desc' },
      },
    );
    for (const periodo of periodos) {
      const fechasDelPeriodo = fechas.filter(
        (fecha) =>
          fecha.slice(0, 10) >= periodo.fechaDesde &&
          fecha.slice(0, 10) <= periodo.fechaHasta,
      );
      if (
        fechasDelPeriodo.every((fecha) =>
          planes.some((plan) => vigenteEn(plan, fecha)),
        )
      )
        continue;
      if (
        planes.some(
          (plan) =>
            plan.deletedAt === null &&
            plan.fechaDesde <= periodo.fechaHasta &&
            plan.fechaHasta >= periodo.fechaDesde,
        )
      ) {
        throw new Error(
          `Un plan de ${persona.numeroDocumento} se superpone con el período de demostración.`,
        );
      }
      const plan = crearPlan(
        em,
        alumno,
        profesor,
        objetivo,
        porNombre,
        periodo,
        (planes[0]?.numeroPlan ?? 0) + 1,
      );
      planes.unshift(plan);
    }

    let creados = 0;
    let existentes = 0;
    for (const [indice, fechaLocal] of fechas.entries()) {
      const fecha = new Date(`${fechaLocal}-03:00`);
      const comentario = `Demostración de historial · Sesión ${indice + 1}`;
      const previo = await em.findOne(
        Entrenamiento,
        { alumno, fecha, comentario },
        { filters: false },
      );
      if (previo) {
        if (previo.deletedAt !== null) {
          throw new Error(
            `La sesión de demostración ${indice + 1} de ${persona.numeroDocumento} fue dada de baja.`,
          );
        }
        existentes++;
        continue;
      }
      const plan = planes.find((candidato) => vigenteEn(candidato, fechaLocal));
      if (!plan)
        throw new Error(
          `No hay un plan vigente para ${persona.numeroDocumento} el ${fechaLocal}.`,
        );
      const entrenamiento = em.create(Entrenamiento, {
        alumno,
        plan,
        fecha,
        comentario,
        ...auditoria(alumno.usuario),
      });
      const [sentadilla, press] = plantilla.fuerza[0];
      const [pesoMuerto] = plantilla.fuerza[1];
      const esPesoMuerto = indice === 11;
      const realizado = em.create(EjercicioRealizado, {
        entrenamiento,
        ejercicio: porNombre.get(esPesoMuerto ? pesoMuerto : sentadilla),
        ...auditoria(alumno.usuario),
      });
      for (const [cantidad, peso] of [
        [8, 22.5 + indice * 2.5],
        [10, 0],
        [12, null],
      ]) {
        em.create(Serie, {
          ejercicioRealizado: realizado,
          cantidad,
          peso,
          ...auditoria(alumno.usuario),
        });
      }
      const accesorio = em.create(EjercicioRealizado, {
        entrenamiento,
        ejercicio: porNombre.get(press),
        ...auditoria(alumno.usuario),
      });
      em.create(Serie, {
        ejercicioRealizado: accesorio,
        cantidad: 8,
        peso: null,
        ...auditoria(alumno.usuario),
      });
      creados++;
    }
    resultados.push({ alumno: persona.numeroDocumento, creados, existentes });
  }
  return resultados;
}

function identidadActiva(usuario, rol) {
  return (
    usuario.estaActivo() &&
    usuario.rol.estaActivo() &&
    usuario.rol.nombre === rol
  );
}

function vigenteEn(plan, fechaLocal) {
  const dia = fechaLocal.slice(0, 10);
  return (
    plan.deletedAt === null && dia >= plan.fechaDesde && dia <= plan.fechaHasta
  );
}

function crearPlan(
  em,
  alumno,
  profesor,
  objetivo,
  ejercicios,
  periodo,
  numeroPlan,
) {
  const audit = auditoria(profesor.usuario);
  const plan = em.create(Plan, {
    alumno,
    profesor,
    objetivo,
    ...periodo,
    numeroPlan,
    fechaRegistro: new Date(`${periodo.fechaDesde}T00:00:00-03:00`),
    ...audit,
  });
  const bloque = (nombres) =>
    nombres.map((nombre, indice) =>
      Object.assign(new EjercicioPlanificado(), {
        ejercicio: ejercicios.get(nombre),
        orden: indice + 1,
        ...audit,
      }),
    );
  plan.movilidad.add(bloque(plantilla.movilidad));
  plan.core.add(bloque(plantilla.core));
  for (const [indice, ejerciciosDia] of plantilla.fuerza.entries()) {
    const dia = em.create(DiaDelPlan, { plan, orden: indice + 1, ...audit });
    dia.ejercicios.add(bloque(ejerciciosDia));
    plan.diasPlan.add(dia);
  }
  for (const [indice, cantidadObjetivo] of plantilla.cantidades.entries()) {
    em.create(PrescripcionSemanal, {
      plan,
      nroSemana: indice + 1,
      cantidadObjetivo,
      series: 3,
      rir: 2,
      segundosDeDescanso: 90,
      ...audit,
    });
  }
  return plan;
}

if (!process.env.DB_HOST || !process.env.DB_NAME) {
  throw new Error(
    'Configurá DB_HOST y DB_NAME de la base de demostración antes de ejecutar la carga.',
  );
}
const orm = await MikroORM.init(config);
try {
  const resultados = await RequestContext.create(orm.em, () =>
    orm.em.transactional(cargar),
  );
  console.table(resultados);
} finally {
  await orm.close();
}
