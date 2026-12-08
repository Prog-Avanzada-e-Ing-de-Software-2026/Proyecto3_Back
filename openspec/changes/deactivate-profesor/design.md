# Design

## Context

`Profesor.darDeBaja()` cambia el estado del agregado y rechaza una baja repetida. `Alumno.profesorAsignado` representa la asignación vigente; la autoría de un plan se guarda aparte en `Plan.profesor`. La baja conserva la autoría y no altera planes ni entrenamientos.

## Goals / Non-Goals

- **Objetivos:** reutilizar la transición del dominio; revocar el acceso mediante la baja de la cuenta; desasignar sin perder historial; leer la actividad del perfil a partir de `activo`.
- **Fuera de alcance:** consulta previa y conteo, reasignación, reactivación, cambios al seed, permisos por defecto y refactors de autenticación.

## Decisions

### 1. Un comando HTTP, sin paso previo en el backend

`ProfesoresController` obtiene el identificador de la ruta y el actor autenticado y delega en `DeactivateProfesorUseCase`. Aplica `PROFESOR_ELIMINAR` como permiso efectivo y documenta el `204` sin cuerpo y los errores con Swagger. No declara un DTO de cuerpo ni agrega un pipe para rechazar cuerpos no consumidos. El actor sale exclusivamente del contexto autenticado, como en la HU 20.

Distinguir un Profesor inexistente de uno ya dado de baja con una lectura explícita que incluya inactivos. Usar el error existente `PROFESOR_YA_DADO_DE_BAJA` para el conflicto.

Si la lectura activa de la cuenta devuelve `null`, el caso de uso relee el perfil antes de mutar: devuelve `409 PROFESOR_YA_DADO_DE_BAJA` si otra baja ya se confirmó, o `404 USUARIO_NO_ENCONTRADO` si el perfil sigue activo con la misma cuenta ausente o inactiva. No se agrega un `GET` de impacto: el conteo de la confirmación permanece fuera del alcance aprobado.

### 2. Dominio y aplicación preparan la baja conjunta

`DeactivateProfesorUseCase` lee el Profesor, el Usuario desde el caso de uso de Auth y todos los alumnos asignados, incluidos inactivos y sin paginar. `DeactivateProfesorDomainService` aplica `Profesor.darDeBaja()` y `Alumno.desasignarProfesor()` solo a los alumnos del profesor objetivo. Aplicación completa la auditoría de baja de perfil y cuenta y solo la de edición de los alumnos desasignados, con el mismo actor e instante.

`AlumnosModule` registra una sola vinculación del repositorio de Alumno y exporta `FindAlumnosAsignadosIncluyendoBajaUseCase`, no el repositorio. `ProfesoresModule` usa esa lectura para la baja, mientras que `AlumnosModule` usa la lectura de profesor activo para listar sus alumnos asignados. Como excepción acotada a este par, ambos módulos difieren la resolución del otro con `forwardRef()`. No hay un ciclo de inyección entre casos de uso ni se usa la colección inversa de Profesor.

### 3. Escritura atómica sobre el estado validado

`IProfesorRepository.deactivateWithUsuarioAndDeasignacion` reemplaza el puerto transaccional exclusivo. Recibe entidades mutadas y las precondiciones tomadas antes de ejecutar el dominio. Como en [HU 20](../deactivate-alumno/design.md), las lecturas usan `disableIdentityMap` y `FlushMode.COMMIT`; la escritura abre `@Transactional()` con `clear: true` sobre un fork padre privado. La UoW de la petición no recibe entidades mutadas ni escrituras adelantadas o posteriores a un rollback.

El repositorio bloquea Profesor → Usuario → todos los alumnos asignados, por ID ascendente. Comprueba el estado previo de perfil y cuenta y el conjunto de alumnos bajo bloqueo, incluidos sus vínculos, actividad y auditoría. Si difiere, no escribe; el caso de uso reintenta una vez desde sus lecturas. Si ya ganó otra baja, devuelve el conflicto semántico existente; si el estado sigue cambiando, aborta sin guardar y devuelve el conflicto genérico vigente (`409 CONFLICTO`). Si coincide, copia solo los campos ya determinados: actividad y auditoría de baja del Profesor, auditoría de baja de Usuario, y asignación y auditoría de edición de los alumnos. No ejecuta el servicio ni recalcula fechas.

El seed `alumnos`, único escritor vigente de asignaciones, toma un bloqueo de escritura sobre el Profesor y comprueba su actividad dentro de la transacción que guarda cada par Alumno–Usuario. Si el seed gana el bloqueo, la baja verá la nueva asignación; si gana la baja, el seed no crea el par. La futura HU 23 debe respetar el mismo protocolo: bloquear profesores afectados en orden estable (antes de los alumnos), revalidar el destino activo y mantener los bloqueos hasta confirmar. El bloqueo de un alumno no protege por sí solo nuevas asignaciones y la FK no valida la actividad del profesor.

### 4. Actividad del perfil independiente del filtro de Usuario

Excluir a `Profesor` del filtro global `bajaLogica`, también en la configuración de pruebas que lo reproduce. El dominio usa `estaActivo()`; las lecturas habituales de profesores activos filtran por `activo = true`, y las lecturas históricas incluyen inactivos de forma explícita. Verificar que un filtro aplicado a la relación obligatoria con Usuario no oculte perfiles cuando la lectura debe incluirlos y que recuperar un plan no dependa de que su autor esté activo. Limitar cualquier excepción a la relación que la necesite; no desactivar el filtro de forma global ni en las lecturas directas de Usuario.

Se descarta reutilizar `deletedAt` como criterio de actividad del perfil. Se conservan los campos de auditoría y la restricción existente que los mantiene coherentes con `activo`. El login, el refresh y el guard mantienen sus comprobaciones actuales sobre la cuenta.

## Risks / Trade-offs

- **Baja parcial o doble:** comprobar rollback y solicitudes concurrentes con PostgreSQL real. El segundo intento no sobrescribe al primer actor.
- **Historial oculto o acceso ampliado:** verificar que la baja no oculte planes de un autor inactivo ni vuelva visible un Profesor inactivo en lecturas habituales.
- **Permiso sin asignar:** el endpoint exige el permiso efectivo. Publicarlo no lo concede a ningún rol.
- **Escritores futuros:** un escritor que omita el protocolo podría asignar alumnos tras la baja. Registrar un plan no cambia asignaciones; su bloqueo consultivo por alumno y su validación de actividad previa no se modifican ni se serializan con esta baja.

## Migration Plan

Afecta los módulos de profesores y la integración con alumnos y auth; se usa el esquema existente, sin migraciones ni cambios de dependencias o seed. Un rollback técnico del refactor vuelve al comando anterior; no reactiva profesores ni restaura asignaciones ya eliminadas.

## Test Strategy

- **Dominio y aplicación:** verificar baja y desasignación pura, alumnos ajenos, ausencia de alumnos, cuenta ausente y auditoría de las entidades preparadas antes de escribir.
- **HTTP e integración:** comprobar el contrato, el permiso efectivo y la pérdida de acceso en login, refresh y rutas protegidas.
- **PostgreSQL real:** comprobar el estado, las asignaciones y la auditoría persistida, rollback, dos bajas simultáneas, cuenta oculta entre lecturas, cambio de asignaciones antes de guardar, carrera del seed, filtros y continuidad de consulta y entrenamiento.
