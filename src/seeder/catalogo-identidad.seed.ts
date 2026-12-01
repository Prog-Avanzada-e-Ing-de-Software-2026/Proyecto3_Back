import type { INestApplicationContext } from '@nestjs/common';
import { CreatePermisoUseCase } from '../modules/auth/application/use-cases/create-permiso.use-case.js';
import { CreateRolUseCase } from '../modules/auth/application/use-cases/create-rol.use-case.js';
import { ListPermisosUseCase } from '../modules/auth/application/use-cases/list-permisos.use-case.js';
import { ListRolesUseCase } from '../modules/auth/application/use-cases/list-roles.use-case.js';
import {
  NOMBRES_PERMISO,
  NOMBRES_ROL,
} from '../modules/auth/domain/catalogos.js';
import type {
  NombrePermiso,
  NombreRol,
} from '../modules/auth/domain/catalogos.js';
import type { CreatePermisoDto } from '../modules/auth/presentation/dto/create-permiso.dto.js';
import type { CreateRolDto } from '../modules/auth/presentation/dto/create-rol.dto.js';

// Los nombres se acotan al catálogo: el seed no puede inventar un permiso ni un
// rol que el código no conozca.
interface PermisoInicial extends CreatePermisoDto {
  nombre: NombrePermiso;
  descripcion: string;
}

interface RolInicial extends CreateRolDto {
  nombre: NombreRol;
  permisos: NombrePermiso[];
}

const PERMISOS_INICIALES: readonly PermisoInicial[] = [
  {
    nombre: NOMBRES_PERMISO.ROL_CONSULTAR,
    descripcion: 'Consultar el catálogo de roles.',
  },
  {
    nombre: NOMBRES_PERMISO.ROL_CREAR,
    descripcion: 'Dar de alta roles del catálogo.',
  },
  {
    nombre: NOMBRES_PERMISO.ROL_EDITAR,
    descripcion: 'Editar el nombre y la descripción de un rol.',
  },
  {
    nombre: NOMBRES_PERMISO.ROL_PERMISOS,
    descripcion: 'Reemplazar el conjunto de permisos de un rol.',
  },
  {
    nombre: NOMBRES_PERMISO.PERMISO_CONSULTAR,
    descripcion: 'Consultar el catálogo de permisos.',
  },
  {
    nombre: NOMBRES_PERMISO.PERMISO_CREAR,
    descripcion: 'Dar de alta permisos del catálogo.',
  },
  {
    nombre: NOMBRES_PERMISO.PERMISO_EDITAR,
    descripcion: 'Editar el nombre y la descripción de un permiso.',
  },
  {
    nombre: NOMBRES_PERMISO.PLAN_CREAR,
    descripcion: 'Dar de alta planes.',
  },
  {
    nombre: NOMBRES_PERMISO.PLAN_CONSULTAR,
    descripcion: 'Consultar planes.',
  },
  {
    nombre: NOMBRES_PERMISO.PLAN_EDITAR,
    descripcion: 'Editar planes.',
  },
  {
    nombre: NOMBRES_PERMISO.PLAN_ELIMINAR,
    descripcion: 'Eliminar planes.',
  },
  {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_CREAR,
    descripcion: 'Dar de alta entrenamientos.',
  },
  {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR,
    descripcion: 'Consultar entrenamientos.',
  },
  {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_EDITAR,
    descripcion: 'Editar entrenamientos en curso.',
  },
  {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_FINALIZAR,
    descripcion: 'Finalizar entrenamientos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_CREAR,
    descripcion: 'Dar de alta alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_CONSULTAR,
    descripcion: 'Consultar alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_EDITAR,
    descripcion: 'Editar alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_ELIMINAR,
    descripcion: 'Eliminar alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_ASIGNAR,
    descripcion: 'Asignar un profesor a alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.ALUMNO_REACTIVAR,
    descripcion: 'Reactivar alumnos.',
  },
  {
    nombre: NOMBRES_PERMISO.PROFESOR_CREAR,
    descripcion: 'Dar de alta profesores.',
  },
  {
    nombre: NOMBRES_PERMISO.PROFESOR_CONSULTAR,
    descripcion: 'Consultar profesores.',
  },
  {
    nombre: NOMBRES_PERMISO.PROFESOR_EDITAR,
    descripcion: 'Editar profesores.',
  },
  {
    nombre: NOMBRES_PERMISO.PROFESOR_ELIMINAR,
    descripcion: 'Eliminar profesores.',
  },
  {
    nombre: NOMBRES_PERMISO.EJERCICIO_CREAR,
    descripcion: 'Dar de alta ejercicios.',
  },
  {
    nombre: NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    descripcion: 'Consultar ejercicios.',
  },
  {
    nombre: NOMBRES_PERMISO.EJERCICIO_EDITAR,
    descripcion: 'Editar ejercicios.',
  },
  {
    nombre: NOMBRES_PERMISO.EJERCICIO_ELIMINAR,
    descripcion: 'Eliminar ejercicios.',
  },
  {
    nombre: NOMBRES_PERMISO.CATEGORIA_EJERCICIO_CREAR,
    descripcion: 'Dar de alta categorías de ejercicio.',
  },
  {
    nombre: NOMBRES_PERMISO.CATEGORIA_EJERCICIO_CONSULTAR,
    descripcion: 'Consultar categorías de ejercicio.',
  },
  {
    nombre: NOMBRES_PERMISO.CATEGORIA_EJERCICIO_EDITAR,
    descripcion: 'Editar categorías de ejercicio.',
  },
  {
    nombre: NOMBRES_PERMISO.CATEGORIA_EJERCICIO_ELIMINAR,
    descripcion: 'Eliminar categorías de ejercicio.',
  },
  {
    nombre: NOMBRES_PERMISO.MATERIAL_CREAR,
    descripcion: 'Dar de alta materiales.',
  },
  {
    nombre: NOMBRES_PERMISO.MATERIAL_CONSULTAR,
    descripcion: 'Consultar materiales.',
  },
  {
    nombre: NOMBRES_PERMISO.MATERIAL_EDITAR,
    descripcion: 'Editar materiales.',
  },
  {
    nombre: NOMBRES_PERMISO.MATERIAL_ELIMINAR,
    descripcion: 'Eliminar materiales.',
  },
  {
    nombre: NOMBRES_PERMISO.UNIDAD_CREAR,
    descripcion: 'Dar de alta unidades.',
  },
  {
    nombre: NOMBRES_PERMISO.UNIDAD_CONSULTAR,
    descripcion: 'Consultar unidades.',
  },
  {
    nombre: NOMBRES_PERMISO.UNIDAD_EDITAR,
    descripcion: 'Editar unidades.',
  },
  {
    nombre: NOMBRES_PERMISO.UNIDAD_ELIMINAR,
    descripcion: 'Eliminar unidades.',
  },
  {
    nombre: NOMBRES_PERMISO.OBJETIVO_PLAN_CREAR,
    descripcion: 'Dar de alta objetivos de plan.',
  },
  {
    nombre: NOMBRES_PERMISO.OBJETIVO_PLAN_CONSULTAR,
    descripcion: 'Consultar objetivos de plan.',
  },
  {
    nombre: NOMBRES_PERMISO.OBJETIVO_PLAN_EDITAR,
    descripcion: 'Editar objetivos de plan.',
  },
  {
    nombre: NOMBRES_PERMISO.OBJETIVO_PLAN_ELIMINAR,
    descripcion: 'Eliminar objetivos de plan.',
  },
];

const ROLES_INICIALES: readonly RolInicial[] = [
  {
    nombre: NOMBRES_ROL.ADMINISTRADOR,
    permisos: [
      NOMBRES_PERMISO.ROL_CONSULTAR,
      NOMBRES_PERMISO.ROL_CREAR,
      NOMBRES_PERMISO.ROL_EDITAR,
      NOMBRES_PERMISO.ROL_PERMISOS,
      NOMBRES_PERMISO.PERMISO_CONSULTAR,
      NOMBRES_PERMISO.PERMISO_CREAR,
      NOMBRES_PERMISO.PERMISO_EDITAR,
    ],
  },
  // `Profesor` recibe los permisos de plan cuando exista la operación que los
  // exige (`plan:crear`, HU 1); un permiso sin endpoint no se puede ejercer.
  {
    nombre: NOMBRES_ROL.PROFESOR,
    permisos: [],
  },
  {
    nombre: NOMBRES_ROL.ALUMNO,
    permisos: [],
  },
];

/**
 * Carga inicial del catálogo de identidad y autorización.
 *
 * Solo resuelve los casos de uso del módulo `auth` y los ejecuta en orden: la
 * creación, la validación y la auditoría viven en el módulo, no acá. Es
 * idempotente, así que repetirla no duplica filas.
 */
export async function runCatalogoIdentidad(
  app: INestApplicationContext,
): Promise<void> {
  const crearPermiso = app.get(CreatePermisoUseCase);
  const crearRol = app.get(CreateRolUseCase);
  const listarPermisos = app.get(ListPermisosUseCase);
  const listarRoles = app.get(ListRolesUseCase);

  // El alta rechaza duplicados; decidir qué falta es tarea de la carga inicial.
  const permisosExistentes = new Set(
    (await listarPermisos.execute()).map((permiso) => permiso.nombre),
  );

  for (const permiso of PERMISOS_INICIALES) {
    if (!permisosExistentes.has(permiso.nombre)) {
      await crearPermiso.execute(permiso, null);
    }
  }

  const rolesExistentes = new Set(
    (await listarRoles.execute()).map((rol) => rol.nombre),
  );

  for (const rol of ROLES_INICIALES) {
    if (!rolesExistentes.has(rol.nombre)) {
      await crearRol.execute(rol, null);
    }
  }
}
