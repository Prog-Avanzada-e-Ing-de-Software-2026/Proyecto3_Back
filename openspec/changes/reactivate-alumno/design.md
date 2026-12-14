# Design

## Context

`Alumno.reactivar()` ya rechaza un perfil activo con `ALUMNO_ACTIVO` y pone `activo = true`, pero no aplica la RN-31. `IAlumnoRepository.findByIdIncluyendoBaja` carga al Profesor asignado con la unidad de trabajo de la petición, `findByIdIncluyendoBajaAislado` es aislada pero no carga esa relación, y `deactivateWithUsuario` ya resuelve la baja conjunta de Alumno y Usuario. `FindUsuarioByIdIncluyendoBajaUseCase` existe y su adaptador lee con `filters: false` y `disableIdentityMap`. La HU 31 aporta el patrón de comando, resultado, uso del actor y transacción.

**Leer primero:** [propuesta](proposal.md) para el alcance y [delta de identidad](specs/identidad-usuario/spec.md) para el comportamiento observable.

## Goals / Non-Goals

**Objetivos:** aplicar la RN-31 dentro del agregado `Alumno`, mantener una sola transacción con verificación de estado esperado, y conservar la auditoría y el historial existentes.

**No objetivos:** un servicio de dominio nuevo, un escritor de asignaciones, un mecanismo genérico de auditoría, un bus de eventos o un cambio de esquema.

## Decisions

### 1. Dominio: completar `Alumno.reactivar()`

La entidad valida la transición (`ALUMNO_ACTIVO`), desasigna al Profesor cuando la relación está cargada y ese Profesor no sigue activo, y luego pasa `activo` a `true`. La decisión depende solo de información ya cargada en el agregado; no consulta repositorios ni escribe auditoría. Se usa `Profesor.estaActivo()` porque la baja de Profesor mantiene coherentes `activo` y `deletedAt`.

| Alternativa descartada | Motivo |
| --- | --- |
| `ReactivateAlumnoDomainService` | La regla cabe en la raíz del agregado y depende de un dato cargado; un servicio por coordinación es un antipatrón del repositorio. |
| Decidir la asignación en el repositorio o en el caso de uso | Duplica la regla y la separa del estado que la protege. |
| Reutilizar `asignarProfesor()` para conservar la referencia | Vuelve a validar una asignación existente y escribe desde el comando una operación que no cambió. |

### 2. Lectura aislada específica

Se agrega `findByIdIncluyendoBajaAisladoConProfesor(id)` a `IAlumnoRepository` y su adaptador delega en una única lectura con `populate: ['profesorAsignado']`, `filters: false`, `disableIdentityMap: true` y `flushMode: FlushMode.COMMIT`. Devuelve una instancia desacoplada de la unidad de trabajo de la petición, de modo que mutarla no deje cambios pendientes ni provoque un autoflush. La misma variante se reutiliza en la asignación, que también necesita el estado del Profesor.

| Alternativa descartada | Motivo |
| --- | --- |
| Añadir `populate` a `findByIdIncluyendoBaja` | Cambia el costo y el alcance de las lecturas de otros consumidores. |
| Reutilizar `findByIdIncluyendoBajaAislado` | No carga el Profesor y no permite distinguir «sin asignación» de «Profesor inactivo». |
| Reutilizar `findByIdIncluyendoBaja` | Comparte la unidad de trabajo ordinaria; mutar antes de la transacción deja estado pendiente. |

### 3. Instantánea del estado esperado

`domain/interfaces/estado-alumno-para-reactivacion.ts` define `getEstadoAlumnoParaReactivacion(alumno)` —extiende `getEstadoAlumnoParaBaja` con la identidad y el estado activo del Profesor asignado, o `null`— y el tipo `EstadoReactivacionAlumno`, compuesto por el estado del Alumno y `getAuditoriaBaja(usuario)`. Los contratos de baja no se renombran ni generalizan: cada operación conserva su instantánea.

### 4. Escritura atómica en el repositorio de Alumno

`IAlumnoRepository.reactivateWithUsuario(alumno, usuario, esperado): Promise<boolean>` reemplaza al comando de Profesor con una variante que confirma la vigencia del estado leído. La implementación abre `@Transactional()` sobre un fork padre privado con `clear: true` y `FlushMode.COMMIT`, y resuelve el `EntityManager` con `TransactionContext.getEntityManager(...)`, como la baja de Alumno.

Dentro de la transacción, con `LockMode.PESSIMISTIC_WRITE`:

1. Si la instantánea declara un Profesor asignado, se bloquea esa fila y se compara identidad y estado activo. No se bloquea ningún Profesor cuando el Alumno no estaba asignado.
2. Se bloquea el Alumno incluyendo bajas y se comparan identidad, `usuarioId`, `profesorAsignadoId`, `activo` y auditoría.
3. Se bloquea la cuenta vinculada incluyendo bajas y se compara identidad y auditoría.
4. Si alguna precondición difiere, no se escribe nada y se devuelve `false`.
5. En caso contrario se transfieren solo `activo`, la referencia de Profesor vigente —o `null`— y la auditoría de edición y baja del Alumno; la cuenta recibe su auditoría solo si estaba dada de baja.
6. Un fallo revierte ambas filas; no se escribe nada del Profesor, de los planes ni de los entrenamientos.

`false` significa exclusivamente «el estado observado dejó de ser vigente»; los errores semánticos y técnicos se propagan.

**Orden de bloqueos.** Profesor → Alumno → Usuario del Alumno. La baja de Profesor bloquea Profesor → su Usuario → alumnos, la baja de Alumno bloquea Alumno → Usuario y el alta de Alumno bloquea Profesor antes de persistir. Ningún camino toma un Alumno antes que el Profesor que lo agrupa, ni una cuenta antes que su perfil, así que el orden es acíclico y compatible con los escritores vigentes. El Profesor solo se bloquea cuando la instantánea lo declara asignado.

### 5. Caso de uso y reintento acotado

`ReactivateAlumnoUseCase.execute(id, actorId)`:

1. `exigirActor(actorId)` y un único `Date` para toda la operación exitosa.
2. Lee el perfil con `findByIdIncluyendoBajaAisladoConProfesor`; si no existe, `ALUMNO_NO_ENCONTRADO`.
3. Captura la instantánea del Alumno y del Profesor, invoca `alumno.reactivar()` —que produce `ALUMNO_ACTIVO` con precedencia, igual que la reactivación de Profesor— y luego resuelve la cuenta con `FindUsuarioByIdIncluyendoBajaUseCase`; si no existe, `USUARIO_NO_ENCONTRADO`.
4. Captura la auditoría previa de la cuenta, prepara la auditoría del Alumno y, cuando corresponde, la de la cuenta con el mismo actor e instante, y delega la escritura.
5. Ante `false`, repite con lecturas nuevas y reevalúa la transición, hasta dos intentos totales. Las entidades mutadas no se reutilizan.
6. Al agotar los intentos, relee el perfil e invoca `reactivar()` sobre esa lectura descartable: si otra solicitud confirmó, emerge `ALUMNO_ACTIVO`; si no, `ConflictoEstadoError` (`409`).

Se inyectan `ALUMNO_REPOSITORY` con `Pick` de los métodos usados y el caso de uso de `auth`, siguiendo la baja. No se capturan excepciones: el filtro global traduce y ningún fallo de persistencia devuelve éxito. El resultado es `AlumnoReactivadoResult { id, mensaje }` con el texto `El alumno fue reactivado correctamente.`.

La lectura de la cuenta incorpora la opción `lecturaAislada` en `FindUsuarioByIdIncluyendoBajaUseCase` y en su adaptador, que suma `FlushMode.COMMIT` a la lectura explícita con bajas. La mutación preparada de la cuenta no entra así en la unidad de trabajo de la petición ni provoca un autoflush, igual que en la baja. La opción es aditiva: los consumidores actuales conservan el comportamiento vigente.

| Alternativa descartada | Motivo |
| --- | --- |
| Duplicar la lectura de `Usuario` en el módulo de alumnos | Repite un caso de uso de `auth` y saltea el borde del agregado dueño. |
| Mutar la cuenta leída con el flush ordinario | Deja un cambio pendiente en la unidad de trabajo de la petición antes de la transacción. |

### 6. Presentación y permiso

`AlumnosController` recibe `POST :id/reactivar` con `AlumnoIdParamsDto`, `@ActorActual()`, `@RequierePermiso(NOMBRES_PERMISO.ALUMNO_REACTIVAR)` y `@HttpCode(HttpStatus.OK)`, sin cuerpo, y documenta `200`, `400`, `401`, `403`, `404` y `409` en OpenAPI reutilizando el esquema en línea de la reactivación de Profesor. No se agrega una clase de respuesta nueva porque el contrato es el mismo objeto simple. El caso de uso se registra como provider de `AlumnosModule` sin exportarse.

`NOMBRES_PERMISO.ALUMNO_REACTIVAR` ya existe en el catálogo y en `PERMISOS_INICIALES`; falta agregarlo a los permisos de `Administrador` en `ROLES_INICIALES`. La reconciliación del seed es aditiva e idempotente y no toca los otros roles.

## Risks / Trade-offs

- **Instantánea incompleta:** si se compara solo `updatedAt`, una edición ajena podría pasar inadvertida; se comparan actividad, vínculo, asignación y auditoría, verificados bajo bloqueo.
- **Carrera entre baja de Profesor y reactivación:** el nuevo intento relee la asignación y reevalúa la RN-31; una baja confirmada nunca se reconstruye.
- **Autoflush accidental:** la lectura aislada y el fork privado evitan que la mutación previa entre en la unidad de trabajo de la petición. Probar el camino de conflicto para confirmar que no se escribe nada.
- **Permiso no aplicado en instalaciones existentes:** sin volver a ejecutar la carga inicial, un Administrador puede no tener `alumno:reactivar`; se informa al usuario y no se tocan permisos reales.
- **Efecto de seguimiento:** la reactivación habilita el perfil por su estado persistido; no se agrega infraestructura de eventos y no se alteran planes ni entrenamientos.

## Migration Plan

Sin migraciones, columnas, restricciones ni dependencias nuevas. Afecta `alumnos` (entidad, puerto, adaptador, caso de uso, resultado, controller y módulo) y `seeder/catalogo-identidad.seed.ts`. La habilitación en instalaciones existentes usa la reconciliación aditiva del catálogo. Revertir el código retira el comando y conserva las reactivaciones ya confirmadas; los permisos reconciliados se revisan por el procedimiento administrativo vigente.

## Test Strategy

| Nivel | Evidencia |
| --- | --- |
| Dominio | `Alumno.reactivar()` con Profesor activo, inactivo y ausente, y rechazo del perfil activo sin cambios (RN-31). |
| Aplicación | Orquestación del caso de uso con dobles de los puertos: precedencia `ALUMNO_NO_ENCONTRADO` → `ALUMNO_ACTIVO` → `USUARIO_NO_ENCONTRADO`, auditoría con el mismo actor e instante, reintento acotado y conflicto final. |
| Persistencia y HTTP | Integración con PostgreSQL real y aplicación Nest inicializada: `200` con `id` y `mensaje`, `400`, `401`, `403`, `404`, `409`, auditoría de ambos registros, conservación o pérdida de la asignación, historial intacto, fallo de escritura sin cambios y conflicto concurrente sin sustituir auditoría. |
| Regresión | Baja de Alumno y de Profesor, alta de Alumno y acceso con la cuenta reactivada bajo el contrato vigente. |
