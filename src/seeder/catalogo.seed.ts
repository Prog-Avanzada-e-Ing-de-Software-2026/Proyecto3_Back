import type { INestApplicationContext } from '@nestjs/common';
import { MikroORM } from '@mikro-orm/postgresql';
import type { EntityManager } from '@mikro-orm/postgresql';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { OBJECT_STORAGE } from '../common/application/storage/object-storage.interface.js';
import type { IObjectStorage } from '../common/application/storage/object-storage.interface.js';
import { normalizarEmail } from '../common/domain/validaciones.js';
import { NOMBRES_ROL } from '../modules/auth/domain/catalogos.js';
import { Usuario } from '../modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Material } from '../modules/catalogo/materiales/domain/entities/material.entity.js';
import { Unidad } from '../modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { ObjetivoPlan } from '../modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Ejercicio } from '../modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import {
  CATEGORIAS,
  MATERIALES,
  UNIDADES,
  OBJETIVOS_PLAN,
  EJERCICIOS,
} from './data/catalogo.js';
import type { DatoCatalogo } from './data/catalogo.js';

type EntidadCatalogo =
  CategoriaEjercicio | Material | Unidad | ObjetivoPlan | Ejercicio;

async function findAdministrador(em: EntityManager): Promise<Usuario> {
  const email = process.env.ADMIN_INICIAL_EMAIL?.trim();
  if (!email) {
    throw new Error(
      'ADMIN_INICIAL_EMAIL debe identificar un administrador activo existente.',
    );
  }
  const actor = await em.findOne(
    Usuario,
    {
      email: normalizarEmail(email),
      deletedAt: null,
      rol: { nombre: NOMBRES_ROL.ADMINISTRADOR, deletedAt: null },
    },
    { populate: ['rol'], filters: false },
  );
  if (!actor) {
    throw new Error(
      'ADMIN_INICIAL_EMAIL no identifica un administrador activo; ejecute primero los seeds de identidad.',
    );
  }
  return actor;
}

async function readCatalogoIncluyendoBaja<T extends EntidadCatalogo>(
  em: EntityManager,
  entidad: new () => T,
  datos: readonly DatoCatalogo[],
): Promise<Map<string, T>> {
  const filas = await em.find(entidad, {}, { filters: false });
  const existentes = new Map(
    filas.map((fila) => [fila.nombre.toLowerCase(), fila]),
  );
  for (const dato of datos) {
    if (existentes.get(dato.nombre.toLowerCase())?.deletedAt) {
      throw new Error(
        `El registro "${dato.nombre}" está dado de baja; el seed no lo reactiva.`,
      );
    }
  }
  return existentes;
}

function setAuditoriaAlta(entidad: EntidadCatalogo, actorId: number): void {
  entidad.createdAt = new Date();
  entidad.createdById = actorId;
  entidad.updatedAt = null;
  entidad.updatedById = null;
  entidad.deletedAt = null;
  entidad.deletedById = null;
}

async function seedReferencias<
  T extends CategoriaEjercicio | Material | Unidad | ObjetivoPlan,
>(
  app: INestApplicationContext,
  entidad: new () => T,
  datos: readonly DatoCatalogo[],
): Promise<void> {
  const em = app.get(MikroORM).em;
  const actor = await findAdministrador(em);
  const existentes = await readCatalogoIncluyendoBaja(em, entidad, datos);
  for (const dato of datos) {
    if (existentes.has(dato.nombre.toLowerCase())) continue;
    const nueva = new entidad();
    nueva.nombre = dato.nombre;
    nueva.descripcion = dato.descripcion;
    setAuditoriaAlta(nueva, actor.id);
    em.persist(nueva);
  }
  await em.flush();
}

export async function runCategoriasEjercicio(
  app: INestApplicationContext,
): Promise<void> {
  await seedReferencias(app, CategoriaEjercicio, CATEGORIAS);
}

export async function runMateriales(
  app: INestApplicationContext,
): Promise<void> {
  await seedReferencias(app, Material, MATERIALES);
}

export async function runUnidades(app: INestApplicationContext): Promise<void> {
  await seedReferencias(app, Unidad, UNIDADES);
}

export async function runObjetivosPlan(
  app: INestApplicationContext,
): Promise<void> {
  await seedReferencias(app, ObjetivoPlan, OBJETIVOS_PLAN);
}

function requireReferencia<T>(
  referencias: Map<string, T>,
  nombre: string,
  seed: string,
): T {
  const referencia = referencias.get(nombre.toLowerCase());
  if (!referencia)
    throw new Error(`Falta "${nombre}"; ejecute yarn db:seed ${seed}.`);
  return referencia;
}

export async function runEjercicios(
  app: INestApplicationContext,
): Promise<void> {
  const em = app.get(MikroORM).em;
  const actor = await findAdministrador(em);
  const existentes = await readCatalogoIncluyendoBaja(
    em,
    Ejercicio,
    EJERCICIOS,
  );
  const categorias = await readCatalogoIncluyendoBaja(
    em,
    CategoriaEjercicio,
    CATEGORIAS,
  );
  const materiales = await readCatalogoIncluyendoBaja(em, Material, MATERIALES);
  const unidades = await readCatalogoIncluyendoBaja(em, Unidad, UNIDADES);
  const pendientes = EJERCICIOS.filter(
    (dato) => !existentes.has(dato.nombre.toLowerCase()),
  );
  const resueltos = pendientes.map((dato) => ({
    dato,
    categoria: requireReferencia(
      categorias,
      dato.categoria,
      'categorias-ejercicio',
    ),
    unidad: requireReferencia(unidades, dato.unidad, 'unidades'),
    material:
      dato.material === null
        ? null
        : requireReferencia(materiales, dato.material, 'materiales'),
  }));
  if (resueltos.length === 0) return;
  const storage = app.get<IObjectStorage>(OBJECT_STORAGE);
  for (const { dato, categoria, unidad, material } of resueltos) {
    const body = await readFile(
      new URL(`./data/images/${dato.origenId}.jpg`, import.meta.url),
    );
    if (
      body[0] !== 0xff ||
      body[1] !== 0xd8 ||
      body[2] !== 0xff ||
      createHash('sha256').update(body).digest('hex') !== dato.sha256
    ) {
      throw new Error(`Miniatura inválida para el ejercicio ${dato.origenId}.`);
    }
    const foto = await storage.upload({
      key: `ejercicios/seed/${dato.origenId}.jpg`,
      body,
      contentType: 'image/jpeg',
    });
    const ejercicio = new Ejercicio();
    Object.assign(ejercicio, {
      nombre: dato.nombre,
      descripcion: dato.descripcion,
      categoria,
      unidad,
      material,
      foto,
    });
    setAuditoriaAlta(ejercicio, actor.id);
    // Cada alta confirma su progreso; S3 no participa de la transacción PostgreSQL.
    em.persist(ejercicio);
    await em.flush();
  }
}

export async function runCatalogo(app: INestApplicationContext): Promise<void> {
  await runCategoriasEjercicio(app);
  await runMateriales(app);
  await runUnidades(app);
  await runObjetivosPlan(app);
  await runEjercicios(app);
}
