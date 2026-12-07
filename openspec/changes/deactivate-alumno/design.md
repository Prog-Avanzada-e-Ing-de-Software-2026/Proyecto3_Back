# Design

## Context

La HU 20 necesita una baja indivisible de Alumno y Usuario sin mezclar sus repositorios. `Alumno.darDeBaja()` ya valida la transición y cambia `activo`; la base exige consistencia entre ese estado y `deletedAt`. El acceso vigente ya excluye a los usuarios dados de baja. El catálogo contiene `alumno:eliminar`, pero el seed no lo asigna por defecto a `Administrador`.

**Leer primero:** [propuesta](proposal.md) para el alcance y [delta de identidad](specs/identidad-usuario/spec.md) para el contrato observable.

**Dependencia de verificación:** la consulta de historial y detalle de un alumno dado de baja por el profesor asignado se implementa en [la PR #26](https://github.com/Prog-Avanzada-e-Ing-de-Software-2026/Proyecto3_Back/pull/26), no en esta HU. La evidencia positiva de esa consulta requiere que el cambio esté disponible en la rama de prueba; no se duplica ni se modifica la autorización de Entrenamientos aquí.

## Goals / Non-Goals

**Objetivos:** mantener las reglas y la auditoría en dominio y aplicación; asegurar una sola transacción en infraestructura y que una baja concurrente no sobrescriba al primer actor.

**No objetivos:** agregar una unidad de trabajo genérica, un servicio de dominio que consulte perfiles o un refactor transversal de `auth`. No extender los repositorios individuales para escribir agregados ajenos.

## Decisions

### 1. Comando explícito en alumnos

`AlumnosController` valida el identificador con las convenciones de parámetros del proyecto, obtiene el actor de `@ActorActual()` y delega en `DeactivateAlumnoUseCase`. `@RequierePermiso` aplica `ALUMNO_ELIMINAR`; no se compara el nombre del rol. La respuesta exitosa no tiene cuerpo, y el filtro global traduce los errores semánticos. La confirmación es previa a la solicitud en el cliente, no un segundo endpoint ni un campo de control en el body.

El endpoint no declara ni consume un cuerpo de solicitud. Si recibe un cuerpo JSON válido, no lo usa ni valida sus campos; el actor de auditoría sale exclusivamente de la sesión. Es una excepción específica al rechazo de campos de auditoría de `AGENTS.md` §6.2; no altera la validación de los endpoints que sí consumen un DTO de cuerpo.

El caso de uso distingue la ausencia del Alumno de una baja previa reutilizando la lectura explícita `findByIdIncluyendoBaja`. Para la cuenta vinculada utiliza la operación de lectura del módulo dueño (`FindUsuarioByIdUseCase`, expuesto como proveedor si hace falta), nunca su repositorio. Invoca `Alumno.darDeBaja()` y prepara los cuatro campos de edición y baja de ambos registros con un único actor y un único instante; no modifica los datos de alta.

El caso de uso no vuelve a comprobar el estado de la cuenta: un Alumno activo tiene siempre su Usuario activo, porque no existe una baja de cuenta independiente: la única baja de `Usuario` es la conjunta. La verificación definitiva del estado y del vínculo ocurre bajo bloqueo en el adaptador transaccional, que rechaza la operación sin escribir si la cuenta no está activa. Repetirla en aplicación duplicaba la regla sin agregar protección, porque la lectura previa no está serializada.

**Alternativa descartada:** un `PATCH` genérico sobre `activo` permitiría confundir la baja con una edición y diluiría el requisito de auditarla y bloquear el acceso.

### 2. Puerto transaccional exclusivo de la HU 20

Agregar `IDeactivateAlumnoTransaction` para el comando en `alumnos/application/use-cases/`; su implementación se registra en `AlumnosModule` y vive en infraestructura. El puerto recibe las dos entidades ya preparadas. La implementación ejecuta una sola operación `@Transactional()` con el `EntityManager` contextual de MikroORM y persiste únicamente la transición del Alumno y la auditoría de las dos filas. No carga ni modifica planes o entrenamientos, ni cambia el vínculo con el profesor o con la cuenta.

Las lecturas iniciales no garantizan exclusión mutua. En el mismo contexto transaccional, la escritura debe verificar el estado persistido y el vínculo antes de aceptar los cambios, serializando dos bajas sobre el mismo Alumno con bloqueo de fila y verificación bajo el bloqueo. No usar como evidencia de estado el objeto que aplicación ya modificó. Si otra solicitud ya confirmó la baja, devolver el conflicto semántico sin persistir la auditoría del segundo actor. Si falla la escritura de cualquiera de las dos filas, revertir toda la operación.

| Alternativa descartada | Motivo |
| --- | --- |
| Agregar el guardado de Usuario a `IAlumnoRepository` | Mezcla la persistencia del agregado Alumno con una escritura de identidad; el puerto específico mantiene separados los contratos. |
| Invocar una baja de cuenta independiente y luego guardar el Alumno | Esa operación elegiría su propio instante y llamaría a `save()`. Encadenarlas no garantiza una transacción común ni la misma auditoría. La baja de la cuenta pertenece al puerto de esta operación. |
| Agregar una unidad de trabajo genérica o cambiar el guard para consultar perfiles | Amplía el alcance sin necesidad: el comando tiene un límite conocido y el guard ya rechaza una cuenta dada de baja. |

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
- **Puerto adicional:** se limita al comando de baja. `IAlumnoRepository` e `IUsuarioRepository` no se convierten en puertos de escritura cruzada.
- **Cuenta inactiva con perfil activo:** la aplicación asume que no existe, porque hoy la única baja de `Usuario` es la conjunta. Si otro cambio habilita una baja de cuenta independiente, la lectura del caso de uso devolverá `null` y la operación fallará al preparar la auditoría; ese cambio MUST revisar esta decisión y el rechazo del adaptador transaccional.

## Migration Plan

No hay nuevas dependencias, columnas, restricciones ni migraciones. Se afectan `alumnos` (endpoint, caso de uso y adaptador) y la composición de proveedores necesaria para leer el Usuario de `auth`. El despliegue no requiere volver a ejecutar el seed de identidad ni tiene un backfill de perfiles.

Para rollback técnico, retirar la versión que expone el endpoint. Esto no reactiva a los alumnos ya dados de baja. Revisar por separado cualquier reversión de datos con autorización; no automatizar reactivaciones como parte del rollback.

## Test Strategy

| Nivel | Evidencia |
| --- | --- |
| Dominio y aplicación | Reutilizar la cobertura de la transición de Alumno; verificar que el caso de uso prepara el mismo actor y fecha en ambos registros y no escribe en los rechazos previos. |
| HTTP | Nest inicializado: `204` sin cuerpo, `400`, `401`, `403`, `404` y `409` con los códigos y el formato vigentes. Verificar que la identidad de auditoría no pueda salir del cliente. |
| PostgreSQL real | Verificar ambas filas y sus datos de alta, rollback al fallar una escritura, conflicto concurrente sin pisar auditoría, historial y asignación preservados. |
| Regresión de acceso | Probar contra la baja persistida el rechazo del login, refresh y ruta protegida con sesión previa, y la consulta de un profesor activo que sigue asignado. |
