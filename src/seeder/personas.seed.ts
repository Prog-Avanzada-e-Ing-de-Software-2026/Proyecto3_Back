import type { INestApplicationContext } from '@nestjs/common';
import { LockMode, MikroORM } from '@mikro-orm/postgresql';
import type { EntityManager } from '@mikro-orm/postgresql';
import { normalizarEmail } from '../common/domain/validaciones.js';
import { PASSWORD_HASHER } from '../modules/auth/auth.repository-tokens.js';
import { NOMBRES_ROL } from '../modules/auth/domain/catalogos.js';
import { exigirCredencial } from '../modules/auth/domain/credencial.js';
import { Usuario } from '../modules/auth/domain/entities/usuario.entity.js';
import { Rol } from '../modules/auth/domain/entities/rol.entity.js';
import type { IPasswordHasher } from '../modules/auth/domain/interfaces/password-hasher.interface.js';
import { Profesor } from '../modules/profesores/domain/entities/profesor.entity.js';
import { Alumno } from '../modules/alumnos/domain/entities/alumno.entity.js';
import { PROFESORES, ALUMNOS } from './data/personas.js';
import type { PersonaInicial } from './data/personas.js';

export async function findAdministrador(em: EntityManager): Promise<Usuario> {
  const email = process.env.ADMIN_INICIAL_EMAIL?.trim();
  if (!email)
    throw new Error(
      'ADMIN_INICIAL_EMAIL debe identificar un administrador activo existente.',
    );
  const actor = await em.findOne(
    Usuario,
    {
      email: normalizarEmail(email),
      deletedAt: null,
      rol: { nombre: NOMBRES_ROL.ADMINISTRADOR, deletedAt: null },
    },
    { filters: false, populate: ['rol'] },
  );
  if (!actor)
    throw new Error(
      'ADMIN_INICIAL_EMAIL no identifica un administrador activo existente.',
    );
  return actor;
}

function setAuditoriaAlta(
  entidad: Usuario | Profesor | Alumno,
  actorId: number,
  instante: Date,
): void {
  entidad.createdAt = instante;
  entidad.createdById = actorId;
  entidad.updatedAt = null;
  entidad.updatedById = null;
  entidad.deletedAt = null;
  entidad.deletedById = null;
}

async function findRolActivo(em: EntityManager, nombre: string): Promise<Rol> {
  const rol = await em.findOne(
    Rol,
    { nombre, deletedAt: null },
    { filters: false },
  );
  if (!rol)
    throw new Error(
      `El rol ${nombre} no existe o está dado de baja; ejecute yarn db:seed catalogo-identidad.`,
    );
  return rol;
}

function isParExistente(
  dato: PersonaInicial,
  perfiles: readonly (Profesor | Alumno)[],
  otrosPerfiles: readonly (Profesor | Alumno)[],
  usuarios: Map<string, Usuario>,
  rol: Rol,
): boolean {
  const perfil = perfiles.find(
    (p) => p.numeroDocumento === dato.numeroDocumento,
  );
  const usuario = usuarios.get(normalizarEmail(dato.email));
  if (!perfil && !usuario) return false;
  if (
    !perfil ||
    !usuario ||
    perfil.usuario.id !== usuario.id ||
    perfil.deletedAt !== null ||
    !perfil.estaActivo() ||
    usuario.deletedAt !== null ||
    usuario.rol.id !== rol.id ||
    otrosPerfiles.some((p) => p.usuario.id === usuario.id)
  ) {
    throw new Error(
      `Conflicto de identidad para el documento ${dato.numeroDocumento}; el seed no modifica cuentas ni perfiles existentes.`,
    );
  }
  return true;
}

function faltaProfesorActivo(documento: string | undefined): Error {
  return new Error(
    `Falta un profesor activo para el documento ${documento}; ejecute yarn db:seed profesores.`,
  );
}

async function seedPersonas(
  app: INestApplicationContext,
  tipo: 'profesores' | 'alumnos',
): Promise<void> {
  const em = app.get(MikroORM).em;
  const actor = await findAdministrador(em);
  const nombreRol =
    tipo === 'profesores' ? NOMBRES_ROL.PROFESOR : NOMBRES_ROL.ALUMNO;
  const rol = await findRolActivo(em, nombreRol);

  // La unicidad incluye bajas: no se deben adoptar cuentas ni reactivar perfiles.
  const profesores = await em.find(
    Profesor,
    {},
    { filters: false, populate: ['usuario.rol'] },
  );
  const alumnos = await em.find(
    Alumno,
    {},
    { filters: false, populate: ['usuario.rol'] },
  );
  const usuarios = new Map(
    (await em.find(Usuario, {}, { filters: false, populate: ['rol'] })).map(
      (usuario) => [normalizarEmail(usuario.email), usuario],
    ),
  );
  const datos: readonly PersonaInicial[] =
    tipo === 'profesores' ? PROFESORES : ALUMNOS;
  const perfiles = tipo === 'profesores' ? profesores : alumnos;
  const otrosPerfiles = tipo === 'profesores' ? alumnos : profesores;
  const pendientes = datos.filter(
    (dato) => !isParExistente(dato, perfiles, otrosPerfiles, usuarios, rol),
  );
  const asignaciones = new Map(
    ALUMNOS.map((a) => [a.numeroDocumento, a.profesorDocumento]),
  );
  const referencias = new Map<string, Profesor>();
  if (tipo === 'alumnos') {
    for (const dato of pendientes) {
      const documento = asignaciones.get(dato.numeroDocumento);
      const esperado = PROFESORES.find((p) => p.numeroDocumento === documento);
      const profesor = profesores.find((p) => p.numeroDocumento === documento);
      if (
        !esperado ||
        !profesor ||
        !profesor.estaActivo() ||
        profesor.deletedAt !== null ||
        profesor.usuario.deletedAt !== null ||
        profesor.usuario.rol.deletedAt !== null ||
        profesor.usuario.rol.nombre !== NOMBRES_ROL.PROFESOR ||
        normalizarEmail(profesor.usuario.email) !==
          normalizarEmail(esperado.email)
      ) {
        throw faltaProfesorActivo(documento);
      }
      referencias.set(dato.numeroDocumento, profesor);
    }
  }
  const hasher = app.get<IPasswordHasher>(PASSWORD_HASHER);
  for (const dato of pendientes) {
    exigirCredencial(dato.numeroDocumento);
    const passwordHash = await hasher.hash(dato.numeroDocumento);
    await em.transactional(async (tx) => {
      const usuario = Usuario.crear({
        email: dato.email,
        passwordHash,
        rol: tx.getReference(Rol, rol.id),
      });
      const comunes = {
        nombre: dato.nombre,
        fechaNacimiento: dato.fechaNacimiento,
        numeroDocumento: dato.numeroDocumento,
        numeroTelefono: dato.numeroTelefono,
        fechaIngreso: new Date(dato.fechaIngreso),
        usuario,
      };
      let perfil: Profesor | Alumno;
      if (tipo === 'profesores') {
        perfil = Profesor.crear(comunes);
      } else {
        const referencia = referencias.get(dato.numeroDocumento);
        // La baja de Profesor toma el mismo bloqueo antes de leer sus alumnos.
        const profesor =
          referencia &&
          (await tx.findOne(Profesor, referencia.id, {
            filters: false,
            refresh: true,
            lockMode: LockMode.PESSIMISTIC_WRITE,
          }));
        if (!profesor?.estaActivo()) {
          throw faltaProfesorActivo(asignaciones.get(dato.numeroDocumento));
        }
        perfil = Alumno.crear({ ...comunes, profesorAsignado: profesor });
      }
      const instante = new Date();
      setAuditoriaAlta(usuario, actor.id, instante);
      setAuditoriaAlta(perfil, actor.id, instante);
      // El flush de transactional confirma ambos o revierte ambos, nunca solo el usuario.
      tx.persist([usuario, perfil]);
    });
  }
}

export async function runProfesores(
  app: INestApplicationContext,
): Promise<void> {
  await seedPersonas(app, 'profesores');
}

export async function runAlumnos(app: INestApplicationContext): Promise<void> {
  await seedPersonas(app, 'alumnos');
}

export async function runPersonas(app: INestApplicationContext): Promise<void> {
  const em = app.get(MikroORM).em;
  await findAdministrador(em);
  await findRolActivo(em, NOMBRES_ROL.PROFESOR);
  await findRolActivo(em, NOMBRES_ROL.ALUMNO);
  await runProfesores(app);
  await runAlumnos(app);
}
