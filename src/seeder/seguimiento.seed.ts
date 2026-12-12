import type { INestApplicationContext } from '@nestjs/common';
import { LockMode, MikroORM, type EntityManager } from '@mikro-orm/postgresql';
import { fechaHoyArgentina } from '../common/domain/tiempo/fecha-hoy-argentina.js';
import { Alumno } from '../modules/alumnos/domain/entities/alumno.entity.js';
import { PASSWORD_HASHER } from '../modules/auth/auth.repository-tokens.js';
import { NOMBRES_ROL } from '../modules/auth/domain/catalogos.js';
import { Rol } from '../modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../modules/auth/domain/entities/usuario.entity.js';
import type { IPasswordHasher } from '../modules/auth/domain/interfaces/password-hasher.interface.js';
import { Ejercicio } from '../modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { EjercicioRealizado } from '../modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../modules/planes/domain/entities/plan.entity.js';
import { PlanFactory } from '../modules/planes/domain/factories/plan.factory.js';
import { Profesor } from '../modules/profesores/domain/entities/profesor.entity.js';
import {
  alumnosSeguimiento,
  profesoresSeguimiento,
} from './data/seguimiento.js';
import { findAdministrador } from './personas.seed.js';

const alta = new Date('2026-05-31T12:00:00-03:00');
const nombresCatalogo = {
  'Press de banca': 'Press de banca con barra',
  Dominadas: 'Dominada',
  Sentadilla: 'Sentadilla completa con barra',
  'Press militar': 'Press de hombros sentado con mancuernas',
  movilidad: 'Estiramiento de cuádriceps en cuadrupedia',
  core: 'Abdominal parcial',
} as const;
const email = (nombre: string) =>
  nombre.toLowerCase() + '@seguimiento.example.test';
function conflicto(dato: string): never {
  throw new Error('Conflicto en el lote de seguimiento: ' + dato);
}

type DatosAlumno = (typeof alumnosSeguimiento)[number];
type ResolverEjercicio = (nombre: keyof typeof nombresCatalogo) => Ejercicio;
async function prepararPlanes(
  em: EntityManager,
  titular: Alumno,
  profesor: Profesor | null,
  objetivo: ObjetivoPlan,
  dato: DatosAlumno,
  ejercicio: ResolverEjercicio,
  existente: boolean,
): Promise<Plan[]> {
  const planes = existente
    ? await em.find(
        Plan,
        { alumno: titular },
        { orderBy: { numeroPlan: 'asc' } },
      )
    : [];
  if (existente && planes.length !== dato.inicios.length)
    conflicto('planes de ' + dato.nombre);
  if (!profesor && dato.inicios.length) conflicto('profesor de ' + dato.nombre);
  for (const [i, fechaDesde] of dato.inicios.entries()) {
    const plan = PlanFactory.crear({
      alumno: titular,
      profesor: profesor!,
      objetivo,
      fechaDesde,
      cantidadSemanas: 12,
      actorId: profesor!.usuario.id,
      ahora: alta,
      comentario: 'Seguimiento ' + dato.nombre,
      movilidad: [ejercicio('movilidad')],
      core: [ejercicio('core')],
      dias: [
        {
          fuerza: [
            ejercicio('Press de banca'),
            ejercicio('Sentadilla'),
            ejercicio('Dominadas'),
          ],
        },
      ],
      prescripcionesSemanales: Array.from({ length: 12 }, () => ({
        series: 3,
        cantidadObjetivo: 8,
        rir: 2,
        segundosDeDescanso: 90,
      })),
    });
    plan.asignarNumero(i + 1);
    if (existente) {
      const actual = planes[i];
      if (
        actual.fechaDesde !== plan.fechaDesde ||
        actual.fechaHasta !== plan.fechaHasta ||
        actual.profesor.id !== profesor!.id ||
        actual.objetivo.id !== objetivo.id ||
        actual.comentario !== plan.comentario ||
        actual.numeroPlan !== plan.numeroPlan
      )
        conflicto('plan de ' + dato.nombre);
    } else {
      em.persist(plan);
      planes.push(plan);
    }
  }

  return planes;
}

async function prepararEntrenamientos(
  em: EntityManager,
  titular: Alumno,
  planes: Plan[],
  dato: DatosAlumno,
  ejercicio: ResolverEjercicio,
  existente: boolean,
) {
  const guardados = existente
    ? await em.find(
        Entrenamiento,
        { alumno: titular },
        {
          populate: [
            'ejerciciosRealizados.series',
            'ejerciciosRealizados.ejercicio',
          ],
          orderBy: { fecha: 'asc' },
        },
      )
    : [];
  if (existente && guardados.length !== dato.sesiones.length)
    conflicto('historial de ' + dato.nombre);
  for (const [indice, sesion] of dato.sesiones.entries()) {
    const plan = planes.find((p) =>
      p.estaActivo(fechaHoyArgentina(sesion.fecha)),
    );
    if (!plan) conflicto('fecha sin plan de ' + dato.nombre);
    const marca = 'Seguimiento ' + dato.nombre + ' ' + (indice + 1);
    const auditoriaSesion = {
      createdById: titular.usuario.id,
      createdAt: sesion.fecha,
    };
    const entrenamiento = existente
      ? guardados[indice]
      : Object.assign(new Entrenamiento(), {
          alumno: titular,
          plan,
          fecha: sesion.fecha,
          comentario: marca,
          ...auditoriaSesion,
        });
    if (
      existente &&
      (entrenamiento.fecha.getTime() !== sesion.fecha.getTime() ||
        entrenamiento.plan.id !== plan.id ||
        entrenamiento.comentario !== marca)
    )
      conflicto(marca);
    const ejercicios = Object.entries(sesion.ejercicios).filter(
      ([, pares]) => pares.length,
    );
    if (
      existente &&
      entrenamiento.ejerciciosRealizados.length !== ejercicios.length
    )
      conflicto(marca);
    for (const [nombre, pares] of ejercicios) {
      const item = ejercicio(nombre as keyof typeof sesion.ejercicios);
      if (existente) {
        const actual = entrenamiento.ejerciciosRealizados
          .getItems()
          .find((e) => e.ejercicio.id === item.id);
        const series = actual?.series
          .getItems()
          .toSorted((a, b) => a.id - b.id);
        if (
          series?.length !== pares.length ||
          pares.some(
            ([peso, cantidad], i) =>
              peso !== series[i].peso || cantidad !== series[i].cantidad,
          )
        )
          conflicto(marca);
      } else {
        const realizado = Object.assign(
          EjercicioRealizado.crear(entrenamiento, {
            ejercicio: item,
            series: pares.map(([peso, cantidad]) => ({ peso, cantidad })),
          }),
          auditoriaSesion,
        );
        for (const serie of realizado.series)
          Object.assign(serie, auditoriaSesion);
        entrenamiento.ejerciciosRealizados.add(realizado);
      }
    }
    if (!existente) em.persist(entrenamiento);
  }
}
async function cargarSeguimiento(em: EntityManager, hasher: IPasswordHasher) {
  const administrador = await findAdministrador(em);
  // Dos ejecuciones sobre el mismo administrador deben observar el lote en orden.
  await em.lock(administrador, LockMode.PESSIMISTIC_WRITE);
  const personas = [...profesoresSeguimiento, ...alumnosSeguimiento];
  const documentos = personas.map((p) => p.documento);
  const opciones = {
    filters: false as const,
    populate: ['usuario.rol'] as const,
  };
  const [usuarios, profesores, alumnos] = await Promise.all([
    em.find(
      Usuario,
      { email: { $in: personas.map((p) => email(p.nombre)) } },
      { filters: false },
    ),
    em.find(Profesor, { numeroDocumento: { $in: documentos } }, opciones),
    em.find(Alumno, { numeroDocumento: { $in: documentos } }, opciones),
  ]);
  const existente =
    usuarios.length > 0 || profesores.length > 0 || alumnos.length > 0;
  if (
    existente &&
    (usuarios.length !== personas.length ||
      profesores.length !== profesoresSeguimiento.length ||
      alumnos.length !== alumnosSeguimiento.length)
  )
    conflicto('identidades incompletas o documento ocupado');
  const auditoria = { createdAt: alta, createdById: administrador.id };
  async function identidad(nombre: string, documento: string, rol: Rol) {
    const usuario = Object.assign(
      Usuario.crear({
        email: email(nombre),
        passwordHash: await hasher.hash(documento),
        rol,
      }),
      auditoria,
    );
    return {
      nombre,
      numeroDocumento: documento,
      usuario,
      fechaNacimiento: '1990-01-01',
      numeroTelefono: '1100000000',
      fechaIngreso: alta,
    };
  }
  function verificar(
    perfil: Alumno | Profesor | undefined,
    nombre: string,
    rol: Rol,
    baja = false,
  ) {
    if (
      !perfil ||
      perfil.nombre !== nombre ||
      perfil.usuario.email !== email(nombre) ||
      perfil.usuario.rol.id !== rol.id ||
      perfil.createdById !== administrador.id ||
      perfil.usuario.createdById !== administrador.id ||
      perfil.estaActivo() === baja ||
      perfil.usuario.estaActivo() === baja
    )
      conflicto(nombre);
  }
  const rolProfesor = await em.findOneOrFail(Rol, {
    nombre: NOMBRES_ROL.PROFESOR,
  });
  const rolAlumno = await em.findOneOrFail(Rol, { nombre: NOMBRES_ROL.ALUMNO });
  const porNombre = new Map<string, Profesor>();
  for (const { nombre, documento } of profesoresSeguimiento) {
    let perfil = profesores.find((p) => p.numeroDocumento === documento);
    if (existente) verificar(perfil, nombre, rolProfesor);
    else {
      perfil = Object.assign(
        Profesor.crear(await identidad(nombre, documento, rolProfesor)),
        auditoria,
      );
      em.persist(perfil);
    }
    porNombre.set(nombre, perfil!);
  }
  await em.flush();
  const objetivo = await em.findOneOrFail(ObjetivoPlan, { nombre: 'Fuerza' });
  const catalogo = await em.find(Ejercicio, {
    nombre: { $in: Object.values(nombresCatalogo) },
  });
  function ejercicio(alias: keyof typeof nombresCatalogo) {
    const item = catalogo.find((e) => e.nombre === nombresCatalogo[alias]);
    if (!item)
      throw new Error(
        'Falta el ejercicio activo ' +
          nombresCatalogo[alias] +
          '. Ejecute yarn db:seed catalogo.',
      );
    return item;
  }
  ejercicio('Press militar');
  for (const dato of alumnosSeguimiento) {
    const profesor = dato.profesor ? porNombre.get(dato.profesor)! : null;
    let alumno = alumnos.find((a) => a.numeroDocumento === dato.documento);
    if (existente) {
      verificar(alumno, dato.nombre, rolAlumno, dato.nombre === 'Bruno');
      if (alumno?.profesorAsignado?.id !== profesor?.id) conflicto(dato.nombre);
    } else {
      alumno = Object.assign(
        Alumno.crear({
          ...(await identidad(dato.nombre, dato.documento, rolAlumno)),
          profesorAsignado: profesor,
        }),
        auditoria,
      );
      em.persist(alumno);
      await em.flush();
    }
    const titular = alumno!;
    const planes = await prepararPlanes(
      em,
      titular,
      profesor,
      objetivo,
      dato,
      ejercicio,
      existente,
    );
    await prepararEntrenamientos(
      em,
      titular,
      planes,
      dato,
      ejercicio,
      existente,
    );
    if (!existente && dato.nombre === 'Bruno') {
      titular.darDeBaja();
      const baja = {
        deletedAt: new Date('2026-12-02T12:00:00-03:00'),
        deletedById: administrador.id,
      };
      Object.assign(titular, baja);
      Object.assign(titular.usuario, baja);
    }
  }
}

export async function runSeguimiento(
  app: INestApplicationContext,
): Promise<void> {
  await app
    .get(MikroORM)
    .em.transactional((em) =>
      cargarSeguimiento(em, app.get<IPasswordHasher>(PASSWORD_HASHER)),
    );
}
