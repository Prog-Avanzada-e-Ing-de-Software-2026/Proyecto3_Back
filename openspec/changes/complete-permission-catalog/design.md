# Design

## Context

El catálogo y la carga inicial de identidad ya existen. Las constantes requeridas se derivan de `Object.values(NOMBRES_PERMISO)` y los nombres requeridos no se pueden renombrar. El seed contiene listas explícitas y separadas de permisos y roles; agregar constantes por sí solo no persiste filas. Ver `proposal.md` para el alcance y la excepción autorizada.

Las fuentes de dominio son `docs/dominio/User Stories.md`, `Reglas de negocio.md` y `Analisis de dominio.md`. Las HU justifican las operaciones; no se inventan reglas RN sobre otorgamiento de permisos. La autorización futura sigue debiendo respetar las reglas de dominio y pertenencia.

## Goals / Non-Goals

**Goals:** ampliar nombres requeridos y permisos iniciales con trazabilidad; preservar completamente roles y asignaciones.

**Non-Goals:** ejecutar seeds reales, crear endpoints, cambiar guards o conceder acceso automáticamente. No se agregan entidades, columnas, índices ni dependencias.

## Decisions

### Catálogo explícito y aditivo

Conservar íntegros los siete nombres y claves actuales. Agregar las siguientes claves a `NOMBRES_PERMISO`, agrupadas por recurso. Reutilizar `NombrePermiso` y el conjunto derivado de nombres requeridos; no crear otra abstracción.

| Clave | Valor |
| --- | --- |
| `PLAN_CREAR` | `plan:crear` |
| `PLAN_EDITAR` | `plan:editar` |
| `PLAN_ELIMINAR` | `plan:eliminar` |
| `ALUMNO_CREAR` | `alumno:crear` |
| `ALUMNO_CONSULTAR` | `alumno:consultar` |
| `ALUMNO_EDITAR` | `alumno:editar` |
| `ALUMNO_ELIMINAR` | `alumno:eliminar` |
| `ALUMNO_ASIGNAR` | `alumno:asignar` |
| `ALUMNO_REACTIVAR` | `alumno:reactivar` |
| `PROFESOR_CREAR` | `profesor:crear` |
| `PROFESOR_CONSULTAR` | `profesor:consultar` |
| `PROFESOR_EDITAR` | `profesor:editar` |
| `PROFESOR_ELIMINAR` | `profesor:eliminar` |
| `EJERCICIO_CREAR` | `ejercicio:crear` |
| `EJERCICIO_CONSULTAR` | `ejercicio:consultar` |
| `EJERCICIO_EDITAR` | `ejercicio:editar` |
| `EJERCICIO_ELIMINAR` | `ejercicio:eliminar` |
| `CATEGORIA_EJERCICIO_CREAR` | `categoria-ejercicio:crear` |
| `CATEGORIA_EJERCICIO_CONSULTAR` | `categoria-ejercicio:consultar` |
| `CATEGORIA_EJERCICIO_EDITAR` | `categoria-ejercicio:editar` |
| `CATEGORIA_EJERCICIO_ELIMINAR` | `categoria-ejercicio:eliminar` |
| `MATERIAL_CREAR` | `material:crear` |
| `MATERIAL_CONSULTAR` | `material:consultar` |
| `MATERIAL_EDITAR` | `material:editar` |
| `MATERIAL_ELIMINAR` | `material:eliminar` |
| `UNIDAD_CREAR` | `unidad:crear` |
| `UNIDAD_CONSULTAR` | `unidad:consultar` |
| `UNIDAD_EDITAR` | `unidad:editar` |
| `UNIDAD_ELIMINAR` | `unidad:eliminar` |
| `OBJETIVO_PLAN_CREAR` | `objetivo-plan:crear` |
| `OBJETIVO_PLAN_CONSULTAR` | `objetivo-plan:consultar` |
| `OBJETIVO_PLAN_EDITAR` | `objetivo-plan:editar` |
| `OBJETIVO_PLAN_ELIMINAR` | `objetivo-plan:eliminar` |

Las tres acciones de Plan representan HU 1, 6 y 7; consultar planes propios o de alumnos asignados sigue la excepción de pertenencia de AGENTS.md §5.10, igual que HU 3–5, 8–13 y 22. `alumno:consultar` y `profesor:consultar` corresponden al listado administrativo de HU 25, no reemplazan esas consultas propias. `eliminar` conserva el nombre convencional aun cuando la operación deba realizar baja lógica. No se agrega `profesor:reactivar`: ninguna HU lo solicita.

Alternativa descartada: generar CRUD indiscriminadamente para todas las entidades. Crearía operaciones sin respaldo o permisos para datos propios. También se descarta renombrar los siete permisos existentes.

### Persistencia sin asignación

Agregar entradas explícitas con descripción en español a `PERMISOS_INICIALES`, reutilizando `runCatalogoIdentidad` y `CreatePermisoUseCase`: conservan normalización, unicidad, auditoría y orden de carga. No cambiar `NOMBRES_ROL`, `NOMBRES_ROL_REQUERIDOS`, `ROLES_INICIALES`, la lógica de creación de roles ni relaciones Rol–Permiso. El administrador tampoco recibe los nuevos permisos automáticamente.

Alternativa descartada: asignar `Object.values(NOMBRES_PERMISO)` al administrador; violaría «Roles no se tocan». No ejecutar la carga durante la implementación.

### Coherencia documental

Registrar en AGENTS.md §5.10 la excepción específica `complete-permission-catalog`: se permite anticipar estos nombres y su carga, pero se difiere toda asignación y endpoint a su cambio correspondiente. No modificar el AGENTS.md global. Este delta sucede a `add-roles-permisos-endpoints`; no volver a los nombres obsoletos de la spec principal ni reescribir o archivar aquel cambio.

## Risks / Trade-offs

- Permisos sin endpoint no ejercitables → consecuencia deliberada y autorizada; no prometer funcionalidades implementadas.
- Conjunto de nombres requeridos ampliado → verificar que no puedan renombrarse; las descripciones siguen editables.
- Asignaciones alteradas accidentalmente → probar las listas exactas previas de los tres roles y la preservación de asignaciones personalizadas.
- Catálogo duplicado entre constantes y seed → prueba de igualdad de conjuntos, sin imponer que no existan permisos manuales en la base.
- Riesgo de seguridad (item 2) por tocar el catálogo de autorización → verificación independiente al implementar; no cambiar guards ni permisos efectivos.

## Migration Plan

No hay migración de esquema. En implementación se comprueban los cambios mediante pruebas aisladas, sin ejecutar seeds reales. La carga posterior será una operación explícita del usuario. Revertir el código revierte la declaración; no elimina permisos ya persistidos, que requieren una decisión separada. No borrar datos como rollback automático.

## Testing

Leer `docs/agreements/testing.md` antes de escribir pruebas. Test-first: observar RED del conjunto ampliado, implementar GREEN y refactorizar. Probar forma y unicidad de claves, preservación de los siete permisos, los 33 nuevos, igualdad con el seed, idempotencia y roles intactos tanto en instalación vacía como con asignaciones personalizadas. Probar a través del caso de uso público que los nuevos nombres requeridos no se renombrarán. Reutilizar suites y arneses existentes; integridad persistente solo con PostgreSQL real aislado, nunca con mocks sustitutivos.

Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate complete-permission-catalog --strict`. Reportar cualquier infraestructura no disponible; no saltar pruebas ni acceder a .env.
