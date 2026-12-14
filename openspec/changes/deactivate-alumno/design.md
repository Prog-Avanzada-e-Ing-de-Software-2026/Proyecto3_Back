# Design

## Context

La HU 20 necesita una baja indivisible de Alumno y Usuario sin encadenar escrituras de distintos repositorios. `Alumno.darDeBaja()` ya valida la transición y cambia `activo`; la base exige consistencia entre ese estado y `deletedAt`. El acceso vigente ya excluye a los usuarios dados de baja. El catálogo contiene `alumno:eliminar`, pero el seed no lo asigna por defecto a `Administrador`.

**Leer primero:** [propuesta](proposal.md) para el alcance y [delta de identidad](specs/identidad-usuario/spec.md) para el contrato observable.

**Dependencia de verificación:** la consulta de historial y detalle de un alumno dado de baja por el profesor asignado se implementa en [la PR #26](https://github.com/Prog-Avanzada-e-Ing-de-Software-2026/Proyecto3_Back/pull/26), no en esta HU. La evidencia positiva de esa consulta requiere que el cambio esté disponible en la rama de prueba; no se duplica ni se modifica la autorización de Entrenamientos aquí.

## Goals / Non-Goals

**Objetivos:** mantener las reglas y la auditoría en dominio y aplicación; asegurar una sola transacción en infraestructura y que una baja concurrente no sobrescriba al primer actor.

**No objetivos:** agregar una unidad de trabajo genérica, un servicio de dominio que consulte perfiles o un refactor transversal de `auth`. No exponer escrituras genéricas de Usuario en el repositorio de Alumno.

## Decisions

### 1. Comando explícito en alumnos

`AlumnosController` valida el identificador con las convenciones de parámetros del proyecto, obtiene el actor de `@ActorActual()` y delega en `DeactivateAlumnoUseCase`. `@RequierePermiso` aplica `ALUMNO_ELIMINAR`; no se compara el nombre del rol. La respuesta exitosa no tiene cuerpo, y el filtro global traduce los errores semánticos. La confirmación es previa a la solicitud en el cliente, no un segundo endpoint ni un campo de control en el body.

El endpoint no declara ni consume un cuerpo de solicitud. Si recibe un cuerpo JSON válido, no lo usa ni valida sus campos; el actor de auditoría sale exclusivamente de la sesión. Es una excepción específica al rechazo de campos de auditoría de `AGENTS.md` §6.2; no altera la validación de los endpoints que sí consumen un DTO de cuerpo.

El caso de uso obtiene el Alumno, incluso si está dado de baja, vía `findByIdIncluyendoBajaAislado` y resuelve el Usuario activo con `FindUsuarioByIdUseCase`. Las lecturas de este comando son aisladas: MikroORM devuelve entidades separadas del contexto de la petición (`disableIdentityMap`, `FlushMode.COMMIT`). El caso de uso captura el estado previo, invoca `Alumno.darDeBaja()` y prepara los cuatro campos de edición y baja de ambos registros con un único actor e instante. La asignación y los datos de alta no cambian.

Si la lectura activa del Usuario devuelve `null`, se relee el Alumno antes de mutar. Si otra solicitud completó ambas bajas, se devuelve `409 ALUMNO_YA_DADO_DE_BAJA`; si el Alumno sigue activo con la misma cuenta ausente o inactiva, se devuelve `404 USUARIO_NO_ENCONTRADO`, sin escrituras. Si cambió el vínculo, se vuelve a leer una vez.

### 2. Una escritura en el repositorio de Alumno

`IAlumnoRepository.deactivateWithUsuario` recibe las dos entidades modificadas y el estado esperado. Reemplaza el adaptador y puerto transaccional exclusivos del comando. La implementación abre una sola operación `@Transactional()` sobre el repositorio ligado a un fork privado, con `clear: true` y `FlushMode.COMMIT`. El contexto privado evita que el merge de MikroORM propague estados al contexto de la petición; las entidades de lectura nunca entran en la unidad de trabajo.

La escritura lee y bloquea las filas en orden Alumno → Usuario. Compara identidades, vínculo, actividad, asignación y campos de auditoría previos, no solo `updatedAt`. Si coinciden, transfiere solo `activo` y la auditoría de baja del perfil y la auditoría de baja de Usuario a las instancias frescas. No repite el comportamiento de dominio ni escribe otros atributos. La unidad de trabajo confirma ambas filas o revierte todas las modificaciones.

Si no coinciden las precondiciones, no se escribe nada y aplicación reintenta el flujo completo una sola vez. La baja ganadora se reconoce al releer el perfil; si persiste otro cambio de estado, se aborta sin modificar auditoría y se devuelve el conflicto genérico vigente (`409 CONFLICTO`).

| Alternativa descartada | Motivo |
| --- | --- |
| Mantener otro puerto exclusivo de baja | Duplica el borde de persistencia del comando; el repositorio dueño ya delimita la escritura nombrada. |
| Guardar Usuario y Alumno por separado | No garantiza una transacción común. |
| Reasociar las entidades enteras al ORM | Puede sobrescribir datos no implicados en la baja o propagar cambios antes de confirmar. |

### 3. Mantener las asignaciones y las consultas vigentes

Reutilizar `ALUMNO_ELIMINAR` sin modificar el catálogo, el seed ni las asignaciones. La autorización depende del permiso efectivo que ya tenga el actor; un administrador sin el permiso también recibe `403`. La asignación del permiso queda fuera de este cambio. El contrato del frontend se documenta con Swagger y usa `204` como confirmación del servidor.

Excluir únicamente a `Alumno` de las entidades alcanzadas por el filtro global `bajaLogica` en `mikro-orm.config.ts`. Consolidar `activo = true` como criterio explícito para las lecturas activas de `Alumno`, incluidas la búsqueda por identificador y el listado habitual de asignados. Las variantes que piden incluir bajas no agregan ese predicado. Las reglas de dominio usan `Alumno.estaActivo()`; `deletedAt` y `deletedById` siguen siendo datos de auditoría y no reemplazan a `activo` como criterio de lectura.

Verificar también las lecturas que recuperan un `Alumno` como relación para que quitar el filtro global no amplíe su alcance accidentalmente. No cambiar las reglas de autorización de esas consultas: resolver el estado del perfil no sustituye la autorización sobre el recurso. `Profesor`, `Usuario` y las demás entidades conservan el filtro actual; `Profesor` se revisará en su propia HU. No se cambia el esquema ni la restricción de coherencia entre `activo` y `deletedAt`.

La relación obligatoria `Alumno.usuario` tampoco debe ocultar al alumno por un filtro aplicado automáticamente al unir la cuenta. Limitar la excepción a esa relación: las consultas directas de `Usuario`, incluido el login, conservan `bajaLogica`.

## Risks / Trade-offs

- **Baja incompleta o auditoría pisada:** usar una transacción, verificar el estado bajo bloqueo y probar fallo de escritura y concurrencia contra PostgreSQL real.
- **Pérdida de acceso correcta pero pérdida del historial para el profesor:** probar la consulta autorizada posterior a la baja, además de la revocación de acceso del alumno.
- **El permiso puede no estar asignado:** publicar el endpoint no habilita por sí solo a ningún rol; la operación requiere que el actor tenga el permiso efectivo.
- **Lectura de alumnos inactivos expuesta por accidente:** comprobar los caminos habituales y los que incluyen bajas, y verificar que el filtro global siga aplicando a `Profesor`, `Usuario` y los demás modelos.
- **Lectura obsoleta:** la relectura distingue una baja ganadora de una cuenta ausente. El reintento se limita a cambios detectados en las precondiciones; no se reintentan errores de base de datos.

## Migration Plan

No hay nuevas dependencias, columnas, restricciones ni migraciones. Se afectan `alumnos` (endpoint, caso de uso y adaptador) y la composición de proveedores necesaria para leer el Usuario de `auth`. El despliegue no requiere volver a ejecutar el seed de identidad ni tiene un backfill de perfiles.

Para rollback técnico del refactor, volver a la versión anterior del comando. Esto no reactiva a los alumnos ya dados de baja. Revisar por separado cualquier reversión de datos con autorización; no automatizar reactivaciones como parte del rollback.

## Test Strategy

| Nivel | Evidencia |
| --- | --- |
| Dominio y aplicación | Reutilizar la cobertura de la transición de Alumno; verificar que el caso de uso prepara el mismo actor y fecha en ambos registros y no escribe en los rechazos previos. |
| HTTP | Nest inicializado: `204` sin cuerpo, `400`, `401`, `403`, `404` y `409` con los códigos y el formato vigentes. Verificar que la identidad de auditoría no pueda salir del cliente. |
| PostgreSQL real | Verificar ambas filas y sus datos de alta, rollback al fallar una escritura, conflicto concurrente tanto al guardar como entre la lectura del perfil y la cuenta, preservación de auditoría, edición ajena, historial y asignación. |
| Regresión de acceso | Probar contra la baja persistida el rechazo del login, refresh y ruta protegida con sesión previa, y la consulta de un profesor activo que sigue asignado. |
