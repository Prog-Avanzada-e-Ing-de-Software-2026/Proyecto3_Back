## ADDED Requirements

### Requirement: Reactivación conjunta de Profesor y Usuario

`POST /api/profesores/{id}/reactivar` SHALL exigir `profesor:reactivar`. Para un Profesor dado de baja, la operación SHALL reactivar el perfil y su Usuario asociado en una sola transacción, conservar sus identificadores, credenciales e historial y responder `200` con `id` y `mensaje`. SHALL registrar el actor de la reactivación. La reactivación de Profesor MUST NOT reasignar alumnos (HU 31, RN-27, RN-32 y RN-34).

#### Scenario: Reactivación confirmada

- **GIVEN** un Profesor y su Usuario asociado dados de baja y alumnos desasignados durante esa baja
- **WHEN** un actor autorizado confirma la reactivación por el identificador del Profesor
- **THEN** el perfil vuelve a estar activo, la cuenta asociada puede usarse con las credenciales existentes y la respuesta indica que el Profesor fue reactivado correctamente
- **AND** se limpian la fecha y el autor de baja de ambos registros y se audita el cambio con el actor autenticado
- **AND** se conserva el historial y los alumnos quedan tal como estaban antes de la reactivación

#### Scenario: Profesor inexistente o ya activo

- **WHEN** un actor autorizado solicita reactivar un Profesor inexistente o ya activo
- **THEN** la API responde `404` si no existe o `409` si ya está activo y conserva los datos

#### Scenario: Falla en una de las escrituras

- **WHEN** no se puede completar la reactivación de cualquiera de los dos registros
- **THEN** no se confirma la operación y se conserva el estado anterior de ambos

#### Scenario: Solicitudes concurrentes de reactivación

- **WHEN** dos solicitudes autorizadas intentan reactivar al mismo Profesor dado de baja
- **THEN** solo una confirma la reactivación y la otra recibe `409`

### Requirement: Permiso para reactivar Profesor

El catálogo inicial SHALL incluir `profesor:reactivar` y la carga inicial SHALL asignarlo a Administrador. La autorización de la operación SHALL depender del permiso efectivo del actor (HU 31).

#### Scenario: Carga inicial del permiso

- **WHEN** se ejecuta la carga inicial del catálogo de identidad
- **THEN** `profesor:reactivar` queda disponible y asignado a Administrador sin quitar los permisos vigentes

#### Scenario: Solicitud sin sesión o permiso

- **WHEN** se intenta reactivar un Profesor sin sesión válida o sin `profesor:reactivar`
- **THEN** la API responde `401` si la sesión no es válida o `403` si falta el permiso
