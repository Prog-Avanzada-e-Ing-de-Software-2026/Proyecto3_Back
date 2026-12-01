/**
 * Nombres del catálogo de autorización.
 *
 * Un permiso por operación, con la forma `recurso:acción` (`AGENTS.md` §5.10). La
 * fila persistida es la fuente de verdad; estas constantes existen para que el
 * código y el seed nombren lo mismo, y para saber qué nombres exige la
 * especificación y por lo tanto no se pueden cambiar.
 */
export const NOMBRES_ROL = {
  ADMINISTRADOR: 'Administrador',
  PROFESOR: 'Profesor',
  ALUMNO: 'Alumno',
} as const;

export const NOMBRES_PERMISO = {
  ROL_CONSULTAR: 'rol:consultar',
  ROL_CREAR: 'rol:crear',
  ROL_EDITAR: 'rol:editar',
  ROL_PERMISOS: 'rol:permisos',
  PERMISO_CONSULTAR: 'permiso:consultar',
  PERMISO_CREAR: 'permiso:crear',
  PERMISO_EDITAR: 'permiso:editar',
  PLAN_CREAR: 'plan:crear',
  PLAN_CONSULTAR: 'plan:consultar',
  PLAN_EDITAR: 'plan:editar',
  PLAN_ELIMINAR: 'plan:eliminar',
  ENTRENAMIENTO_CREAR: 'entrenamiento:crear',
  ENTRENAMIENTO_CONSULTAR: 'entrenamiento:consultar',
  ENTRENAMIENTO_EDITAR: 'entrenamiento:editar',
  ENTRENAMIENTO_FINALIZAR: 'entrenamiento:finalizar',
  ALUMNO_CREAR: 'alumno:crear',
  ALUMNO_CONSULTAR: 'alumno:consultar',
  ALUMNO_EDITAR: 'alumno:editar',
  ALUMNO_ELIMINAR: 'alumno:eliminar',
  ALUMNO_ASIGNAR: 'alumno:asignar',
  ALUMNO_REACTIVAR: 'alumno:reactivar',
  PROFESOR_CREAR: 'profesor:crear',
  PROFESOR_CONSULTAR: 'profesor:consultar',
  PROFESOR_EDITAR: 'profesor:editar',
  PROFESOR_ELIMINAR: 'profesor:eliminar',
  EJERCICIO_CREAR: 'ejercicio:crear',
  EJERCICIO_CONSULTAR: 'ejercicio:consultar',
  EJERCICIO_EDITAR: 'ejercicio:editar',
  EJERCICIO_ELIMINAR: 'ejercicio:eliminar',
  CATEGORIA_EJERCICIO_CREAR: 'categoria-ejercicio:crear',
  CATEGORIA_EJERCICIO_CONSULTAR: 'categoria-ejercicio:consultar',
  CATEGORIA_EJERCICIO_EDITAR: 'categoria-ejercicio:editar',
  CATEGORIA_EJERCICIO_ELIMINAR: 'categoria-ejercicio:eliminar',
  MATERIAL_CREAR: 'material:crear',
  MATERIAL_CONSULTAR: 'material:consultar',
  MATERIAL_EDITAR: 'material:editar',
  MATERIAL_ELIMINAR: 'material:eliminar',
  UNIDAD_CREAR: 'unidad:crear',
  UNIDAD_CONSULTAR: 'unidad:consultar',
  UNIDAD_EDITAR: 'unidad:editar',
  UNIDAD_ELIMINAR: 'unidad:eliminar',
  OBJETIVO_PLAN_CREAR: 'objetivo-plan:crear',
  OBJETIVO_PLAN_CONSULTAR: 'objetivo-plan:consultar',
  OBJETIVO_PLAN_EDITAR: 'objetivo-plan:editar',
  OBJETIVO_PLAN_ELIMINAR: 'objetivo-plan:eliminar',
} as const;

export type NombreRol = (typeof NOMBRES_ROL)[keyof typeof NOMBRES_ROL];

export type NombrePermiso =
  (typeof NOMBRES_PERMISO)[keyof typeof NOMBRES_PERMISO];

/** Roles que el catálogo MUST contener: renombrarlos los sacaría del catálogo. */
export const NOMBRES_ROL_REQUERIDOS: readonly string[] =
  Object.values(NOMBRES_ROL);

/** Permisos que el catálogo MUST contener: renombrarlos los sacaría del catálogo. */
export const NOMBRES_PERMISO_REQUERIDOS: readonly string[] =
  Object.values(NOMBRES_PERMISO);
