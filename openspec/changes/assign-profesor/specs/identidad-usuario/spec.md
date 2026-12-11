## ADDED Requirements

### Requirement: Asignación del Profesor de un Alumno

El sistema SHALL permitir a un actor con el permiso `alumno:asignar` establecer el `profesorAsignado` de un `Alumno` mediante `PUT /api/alumnos/{id}/profesor` con el cuerpo `{ profesorId }`. La operación SHALL aceptar Alumnos activos con o sin Profesor previo, MUST exigir que el Alumno y el Profesor de destino estén activos, MUST NOT admitir la desasignación y SHALL responder `200` con el identificador del Alumno y un mensaje de éxito (HU 23; RN-26).

#### Scenario: Alumno sin Profesor

- **GIVEN** un Alumno activo sin Profesor asignado y un Profesor activo
- **WHEN** un administrador autorizado envía el identificador de ese Profesor
- **THEN** la API responde `200` con el identificador del Alumno y el mensaje de éxito
- **AND** el Alumno queda asociado a ese Profesor

#### Scenario: Alumno con otro Profesor

- **GIVEN** un Alumno activo asignado a un Profesor y otro Profesor activo
- **WHEN** el administrador envía el identificador del segundo Profesor
- **THEN** la API responde `200` y el Alumno queda asociado al nuevo Profesor
- **AND** el primer Profesor deja de tenerlo entre sus alumnos

#### Scenario: Repetición de la misma asignación

- **GIVEN** un Alumno activo ya asignado a un Profesor activo
- **WHEN** el administrador envía el identificador de ese mismo Profesor
- **THEN** la API responde `200` y el estado de negocio no cambia
- **AND** la auditoría de edición del Alumno se conserva

#### Scenario: Alumno inactivo

- **GIVEN** un Alumno dado de baja y un Profesor activo
- **WHEN** el administrador intenta asignarle ese Profesor, sea el mismo que tenía o uno distinto
- **THEN** la API responde `409` con el código de Alumno inactivo
- **AND** la asignación y la auditoría del Alumno no cambian

#### Scenario: Profesor inactivo

- **GIVEN** un Alumno activo y un Profesor dado de baja
- **WHEN** el administrador intenta asignarle ese Profesor
- **THEN** la API responde `409` con el código de Profesor inactivo
- **AND** la asignación y la auditoría del Alumno no cambian

#### Scenario: Intento de desasignar

- **WHEN** la solicitud envía `profesorId` como `null`, ausente o no entero positivo
- **THEN** la API responde `400` y la asignación existente no cambia

### Requirement: Selección de Profesores activos

La búsqueda del Profesor de destino SHALL reutilizar `GET /api/profesores` con `estado=activo`, `nombre`, `page` y `limit`, con diez resultados por defecto. El Administrador SHALL tener concedidos los permisos `profesor:consultar` y `alumno:asignar`. MUST NOT crearse endpoints, DTOs ni casos de uso nuevos para listar Profesores (HU 23).

#### Scenario: Búsqueda por nombre

- **WHEN** el administrador busca Profesores activos por una parte del nombre
- **THEN** la consulta devuelve los Profesores activos que coinciden, paginados con diez resultados por defecto

#### Scenario: Profesor dado de baja

- **GIVEN** un Profesor dado de baja que coincide con el nombre buscado
- **WHEN** el administrador consulta Profesores activos
- **THEN** ese Profesor no aparece en el resultado

### Requirement: Conservación de planes, entrenamientos y autoría histórica

La asignación SHALL modificar únicamente el `profesorAsignado` del Alumno y su auditoría de edición. MUST NOT modificar planes, entrenamientos, sus autores históricos ni la auditoría de otras entidades. La visibilidad de planes y entrenamientos SHALL seguir la asignación vigente: el nuevo Profesor pasa a ser responsable del seguimiento del Alumno y el anterior deja de serlo, sin que la autoría histórica de un plan otorgue acceso (HU 23; RN-12, RN-27, RN-28, RN-35).

#### Scenario: Planes y entrenamientos conservados

- **GIVEN** un Alumno con planes y entrenamientos registrados
- **WHEN** se le asigna otro Profesor
- **THEN** los planes, sus autores y los entrenamientos permanecen sin cambios

#### Scenario: Acceso del Profesor anterior

- **GIVEN** un Alumno reasignado a otro Profesor
- **WHEN** el Profesor anterior consulta los datos del Alumno o su plan
- **THEN** no accede por haber sido autor del plan ni por la asignación anterior

#### Scenario: Alumno sin Profesor

- **GIVEN** un Alumno sin Profesor asignado
- **WHEN** el Alumno consulta su plan o registra un entrenamiento
- **THEN** la operación sigue siendo posible conforme al alcance vigente

### Requirement: Asignación atómica y conflictos concurrentes

La asignación SHALL confirmarse en una única transacción que revalide bajo bloqueo el estado observado del Alumno y del Profesor de destino. Si entre la lectura y la escritura el Alumno dejó de estar activo, cambió su Profesor o el Profesor de destino dejó de estar activo, el sistema SHALL responder `409` sin escritura parcial y MUST NOT reintentar la asignación automáticamente (HU 23; RN-26).

#### Scenario: Baja concurrente del Alumno

- **GIVEN** un Alumno activo observado por la asignación
- **WHEN** otra operación lo da de baja antes de confirmar la asignación
- **THEN** la asignación responde `409` y no modifica el Alumno

#### Scenario: Baja concurrente del Profesor de destino

- **GIVEN** un Profesor activo observado por la asignación
- **WHEN** otra operación lo da de baja antes de confirmar la asignación
- **THEN** la asignación responde `409` y no modifica el Alumno

#### Scenario: Dos reasignaciones simultáneas

- **GIVEN** un Alumno observado con el mismo Profesor por dos solicitudes de reasignación distintas
- **WHEN** ambas intentan confirmar
- **THEN** solo una modifica la asignación y la otra responde `409` sin sobrescribir la decisión ya confirmada

### Requirement: Errores y autorización de la asignación

La asignación MUST responder `400` ante identificadores inválidos o un cuerpo inválido, `401` sin sesión válida, `403` sin el permiso `alumno:asignar`, `404` cuando el Alumno o el Profesor no existen y `409` ante un conflicto de estado (HU 23).

#### Scenario: Alumno inexistente

- **WHEN** un actor autorizado envía un identificador de Alumno válido que no existe
- **THEN** la API responde `404` con el código de Alumno no encontrado

#### Scenario: Profesor inexistente

- **WHEN** un actor autorizado envía un identificador de Profesor válido que no existe
- **THEN** la API responde `404` con el código de Profesor no encontrado

#### Scenario: Falta de autorización

- **WHEN** una solicitud de asignación carece de sesión válida o del permiso `alumno:asignar`
- **THEN** la API responde `401` si falta una sesión válida o `403` si el actor carece de autorización

### Requirement: Auditoría de la asignación

La asignación SHALL registrar como responsable de la edición al actor autenticado y el momento de la operación. El actor MUST provenir del contexto de autenticación y MUST NOT aceptarse desde el cuerpo de la solicitud. Los datos de alta del Alumno, su estado de baja y la auditoría del Profesor MUST conservarse intactos (HU 23; RN-26).

#### Scenario: Auditoría de la asignación

- **GIVEN** un Alumno activo
- **WHEN** un administrador autenticado le asigna un Profesor distinto
- **THEN** el Alumno registra a ese administrador como autor de la edición y el momento de la operación
- **AND** conserva el autor y el momento de su alta

#### Scenario: Datos de auditoría enviados por el cliente

- **WHEN** el cuerpo de la solicitud incluye cualquier campo de auditoría
- **THEN** la API responde `400` y no modifica el Alumno
