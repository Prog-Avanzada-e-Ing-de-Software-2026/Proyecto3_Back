# Design

## Context

`Profesor.darDeBaja()` ya cambia el estado del agregado y rechaza la baja repetida. El módulo tiene una lectura de profesor activo por Usuario, pero no un controller ni una operación de baja. Los alumnos se vinculan por `Alumno.profesorAsignado`; la autoría de un plan se guarda aparte en `Plan.profesor`.

La HU 20 aporta el precedente de un puerto transaccional dedicado. En la HU 21, la transacción también debe escribir las desasignaciones, sin ocultar esa responsabilidad dentro del repositorio de Profesor.

## Goals / Non-Goals

- **Objetivos:** reutilizar la transición del dominio; revocar el acceso mediante la baja de la cuenta; desasignar sin perder historial; leer la actividad del perfil a partir de `activo`.
- **Fuera de alcance:** consulta previa y conteo, reasignación, reactivación, cambios al seed, permisos por defecto y refactors de autenticación.

## Decisions

### 1. Un comando HTTP, sin paso previo en el backend

`ProfesoresController` obtiene el identificador de la ruta y el actor autenticado y delega en `DeactivateProfesorUseCase`. Aplica `PROFESOR_ELIMINAR` como permiso efectivo y documenta el `204` sin cuerpo y los errores con Swagger. No declara un DTO de cuerpo ni agrega un pipe para rechazar cuerpos no consumidos. El actor sale exclusivamente del contexto autenticado, como en la HU 20.

Distinguir un Profesor inexistente de uno ya dado de baja con una lectura explícita que incluya inactivos. Usar el error existente `PROFESOR_YA_DADO_DE_BAJA` para el conflicto.

El caso de uso no vuelve a comprobar el estado de la cuenta: un Profesor activo tiene siempre su Usuario activo, porque la única baja de `Usuario` es la conjunta y `DeactivateUsuarioUseCase` no está registrado. Esa comprobación pertenece al adaptador, que la ejecuta bajo bloqueo; repetirla en aplicación duplicaba la regla sin serialización y no agregaba protección.

Se descarta un `PATCH` genérico porque la baja tiene consecuencias propias sobre la cuenta y las asignaciones. No se agrega un `GET` de impacto hasta definir el conteo del diálogo.

### 2. Un puerto para la operación completa

`DeactivateProfesorUseCase` define la unidad de trabajo y el actor e instante compartidos. Un puerto específico, `IDeactivateProfesorTransaction`, ejecuta la operación con `@Transactional()` y el EntityManager contextual. No cambia las responsabilidades de los repositorios individuales ni encadena `DeactivateUsuarioUseCase` con guardados independientes. La resolución de la cuenta reutiliza la operación del módulo dueño; no se inyecta su repositorio en aplicación.

El adaptador vuelve a verificar bajo bloqueo el estado persistido del Profesor y el vínculo y estado del Usuario. La verificación no se basa en un objeto ya mutado en memoria. La baja aplica `Profesor.darDeBaja()`, registra los campos de baja y edición en el Profesor y el Usuario, y quita `profesorAsignado` a todos los alumnos vinculados, incluidos los inactivos. En Alumno solo se modifica esa relación y la auditoría de edición, con el mismo actor e instante. No se escriben planes ni entrenamientos.

Bloquear el Profesor antes de resolver las asignaciones y procesar con orden estable las filas afectadas. Volver a comprobar el vínculo de cada alumno antes de escribir para no borrar una asignación que ya no corresponde. Cuando se implemente la HU 23, la asignación deberá coordinarse con el mismo bloqueo y revalidar que el Profesor siga activo; esa operación no forma parte de este cambio.

### 3. Actividad del perfil independiente del filtro de Usuario

Excluir a `Profesor` del filtro global `bajaLogica`, también en la configuración de pruebas que lo reproduce. El dominio usa `estaActivo()`; las lecturas habituales de profesores activos filtran por `activo = true`, y las lecturas históricas incluyen inactivos de forma explícita. Verificar que un filtro aplicado a la relación obligatoria con Usuario no oculte perfiles cuando la lectura debe incluirlos y que recuperar un plan no dependa de que su autor esté activo. Limitar cualquier excepción a la relación que la necesite; no desactivar el filtro de forma global ni en las lecturas directas de Usuario.

Se descarta reutilizar `deletedAt` como criterio de actividad del perfil. Se conservan los campos de auditoría y la restricción existente que los mantiene coherentes con `activo`. El login, el refresh y el guard mantienen sus comprobaciones actuales sobre la cuenta.

## Risks / Trade-offs

- **Baja parcial o doble:** comprobar rollback y solicitudes concurrentes con PostgreSQL real. El segundo intento no sobrescribe al primer actor.
- **Historial oculto o acceso ampliado:** verificar que la baja no oculte planes de un autor inactivo ni vuelva visible un Profesor inactivo en lecturas habituales.
- **Permiso sin asignar:** el endpoint exige el permiso efectivo. Publicarlo no lo concede a ningún rol.
- **Cuenta inactiva con perfil activo:** la aplicación asume que no existe, porque hoy la única baja de `Usuario` es la conjunta. Si otro cambio habilita una baja de cuenta independiente, la lectura del caso de uso devolverá `null` y la operación fallará al entregar la cuenta al puerto; ese cambio MUST revisar esta decisión y el rechazo del adaptador transaccional.

## Migration Plan

Afecta los módulos de profesores y la integración con alumnos y auth; se usa el esquema existente, sin migraciones ni cambios de dependencias o seed. Un rollback técnico retira el endpoint y su comportamiento, pero no reactiva profesores ni restaura asignaciones ya eliminadas.

## Test Strategy

- **Dominio y aplicación:** reutilizar cobertura de `darDeBaja()`; verificar rechazos y coordinación de la escritura con el actor autenticado.
- **HTTP e integración:** comprobar el contrato, el permiso efectivo y la pérdida de acceso en login, refresh y rutas protegidas.
- **PostgreSQL real:** comprobar el estado, las asignaciones y la auditoría persistida, rollback, concurrencia, filtros y continuidad de consulta y entrenamiento.
