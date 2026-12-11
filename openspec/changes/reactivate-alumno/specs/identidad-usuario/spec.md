# Spec Delta

## ADDED Requirements

### Requirement: Reactivación conjunta de Alumno y Usuario

`POST /api/alumnos/{id}/reactivar` SHALL exigir una sesión válida y el permiso efectivo `alumno:reactivar`, operar sobre el identificador del perfil `Alumno` —no sobre el de su cuenta— y no requerir cuerpo. Para un Alumno dado de baja, la operación SHALL reactivar el perfil y su Usuario vinculado en una sola operación indivisible y responder `200` con `id` y `mensaje` (HU 24; RN-32, RN-34).

#### Scenario: Reactivación confirmada

- **GIVEN** un Alumno y su Usuario vinculado dados de baja
- **WHEN** un actor autorizado confirma la reactivación por el identificador del Alumno
- **THEN** el perfil vuelve a estar activo y su cuenta asociada queda habilitada
- **AND** la respuesta indica que el Alumno fue reactivado correctamente

#### Scenario: Alumno inexistente

- **GIVEN** un actor autorizado y un identificador válido sin Alumno asociado
- **WHEN** solicita la reactivación
- **THEN** el sistema responde `404 ALUMNO_NO_ENCONTRADO` sin modificar registros

#### Scenario: Alumno ya activo

- **GIVEN** un Alumno activo con su auditoría vigente
- **WHEN** un actor autorizado solicita su reactivación
- **THEN** el sistema responde `409 ALUMNO_ACTIVO` y no modifica el estado, la asignación ni la auditoría del Alumno ni de su Usuario

#### Scenario: Cuenta vinculada inexistente

- **GIVEN** un Alumno dado de baja cuya cuenta vinculada no existe
- **WHEN** un actor autorizado solicita su reactivación
- **THEN** el sistema responde `404 USUARIO_NO_ENCONTRADO` sin modificar registros

#### Scenario: Falla en una de las escrituras

- **GIVEN** un Alumno dado de baja y su Usuario vinculado
- **WHEN** no se puede completar la persistencia de cualquiera de los dos registros
- **THEN** la operación no informa éxito y se conserva el estado y la auditoría anteriores de ambos

#### Scenario: Solicitudes concurrentes de reactivación

- **GIVEN** un Alumno dado de baja y dos actores autorizados que solicitan su reactivación al mismo tiempo
- **WHEN** una solicitud completa la reactivación conjunta
- **THEN** solo esa solicitud tiene éxito, la otra recibe `409` y la auditoría de la primera no se sustituye

### Requirement: Conservación de identidad, historial y auditoría al reactivar un Alumno

La reactivación de un Alumno SHALL conservar el identificador del perfil, el identificador de su Usuario, el email, el rol, las credenciales y el historial de planes y entrenamientos. La operación MUST registrar en la auditoría de edición el actor autenticado y el instante de la reactivación, MUST limpiar la fecha y el autor de baja de los registros que reactiva y MUST NOT modificar los datos de alta ni `fechaIngreso` (HU 24; RN-29, RN-30, RN-32, RN-34).

#### Scenario: Identidad y auditoría conservadas

- **GIVEN** un Alumno y su Usuario dados de baja, con planes y entrenamientos registrados
- **WHEN** se confirma la reactivación
- **THEN** se limpian la fecha y el autor de baja de ambos registros y se audita la edición con el actor autenticado y el instante de la operación
- **AND** se conservan el identificador del Alumno, el identificador de su Usuario, el email, el rol, la fecha de ingreso y los planes y entrenamientos registrados

#### Scenario: Acceso restablecido con la cuenta existente

- **GIVEN** un Alumno y su Usuario reactivados con sus credenciales previas
- **WHEN** el titular inicia sesión con la misma cuenta
- **THEN** el acceso se concede bajo las condiciones vigentes de autenticación, sin emitir credenciales nuevas ni cambiar el email

#### Scenario: Cuenta vinculada que ya estaba activa

- **GIVEN** un Alumno dado de baja cuya cuenta vinculada conserva `deletedAt` nulo y su auditoría previa
- **WHEN** un actor autorizado confirma la reactivación
- **THEN** solo cambia el perfil del Alumno y la auditoría de la cuenta permanece intacta

### Requirement: Conservación condicional de la asignación de Profesor al reactivar un Alumno

Al reactivar un Alumno, el sistema SHALL conservar el Profesor asignado únicamente si ese Profesor sigue activo. En cualquier otro caso —Profesor dado de baja, asignación eliminada por la baja del Profesor o ausencia de asignación— el Alumno MUST quedar sin Profesor. La reactivación MUST NOT crear una asignación nueva, rehacer una eliminada por una baja confirmada ni modificar el Profesor o sus alumnos (HU 24; RN-31, con las restricciones RN-26 y RN-27).

#### Scenario: Profesor asignado que sigue activo

- **GIVEN** un Alumno dado de baja con un Profesor asignado que sigue activo
- **WHEN** se confirma la reactivación del Alumno
- **THEN** el Alumno queda activo conservando exactamente la misma asignación y el Profesor no cambia

#### Scenario: Profesor asignado dado de baja

- **GIVEN** un Alumno dado de baja cuyo Profesor asignado también está dado de baja
- **WHEN** se confirma la reactivación del Alumno
- **THEN** el Alumno queda activo y sin Profesor asignado

#### Scenario: Alumno sin Profesor asignado

- **GIVEN** un Alumno dado de baja sin Profesor asignado
- **WHEN** se confirma la reactivación del Alumno
- **THEN** el Alumno queda activo y sigue sin Profesor asignado

#### Scenario: Baja del Profesor confirmada durante la reactivación

- **GIVEN** un Alumno dado de baja con un Profesor asignado y una baja de ese Profesor que se confirma antes de la reactivación
- **WHEN** finaliza la reactivación del Alumno
- **THEN** el Alumno queda activo sin Profesor, no se reconstruye la asignación eliminada y ningún alumno del Profesor cambia por esta operación

#### Scenario: Asignación no reemplazada

- **GIVEN** un Alumno dado de baja con un Profesor asignado inactivo
- **WHEN** un actor autorizado confirma la reactivación
- **THEN** el Alumno no recibe otro Profesor y la operación no escribe sobre ningún Profesor

### Requirement: Permiso para reactivar Alumno

La carga inicial del catálogo de identidad SHALL incluir `alumno:reactivar` y SHALL asignarlo a Administrador de forma aditiva, sin quitar los permisos ya asignados. La autorización de la operación SHALL depender del permiso efectivo del actor y MUST NOT decidirse comparando el nombre del rol. El permiso MUST NOT asignarse por defecto a Profesor ni a Alumno (HU 24).

#### Scenario: Carga inicial del permiso

- **WHEN** se ejecuta la carga inicial del catálogo de identidad sobre un catálogo que ya tiene roles y permisos
- **THEN** `alumno:reactivar` queda asignado a Administrador y se conservan los permisos preexistentes de todos los roles

#### Scenario: Carga inicial repetida

- **WHEN** la carga inicial se ejecuta dos veces seguidas
- **THEN** la segunda ejecución no duplica el permiso ni la asignación

#### Scenario: Solicitud sin sesión o sin permiso

- **WHEN** se intenta reactivar un Alumno sin sesión válida o con un actor autenticado que no tiene `alumno:reactivar`
- **THEN** el sistema responde `401` si la sesión no es válida o `403` si falta el permiso, y no modifica registros
