# Alta de Profesor

## ADDED Requirements

### Requirement: Solicitud de alta de Profesor

`POST /profesores` SHALL exigir una sesión válida con permiso `profesor:crear` y los campos `nombre`, `numeroDocumento`, `numeroTelefono`, `fechaNacimiento` y `email`. El DNI SHALL ser un texto de siete u ocho dígitos sin separadores, con espacios exteriores opcionales. La fecha de nacimiento SHALL recibirse como fecha de calendario `YYYY-MM-DD`. La entrada MUST limitarse a estos campos y a `fechaIngreso`. Trazabilidad (HU 17).

#### Scenario: Solicitud sin sesión o permiso

- **GIVEN** una solicitud con datos válidos
- **WHEN** se envía sin sesión válida o con sesión válida sin `profesor:crear`
- **THEN** se responde HTTP 401 o HTTP 403, respectivamente

#### Scenario: Datos requeridos o inválidos

- **GIVEN** una sesión autorizada
- **WHEN** falta un campo obligatorio o el DNI, el email o la fecha de nacimiento tienen formato inválido
- **THEN** se responde HTTP 400 y no se registra el Profesor

#### Scenario: Estado indicado por el cliente

- **GIVEN** una solicitud por lo demás válida
- **WHEN** el cliente envía `activo`
- **THEN** se responde HTTP 400

### Requirement: Fecha de ingreso y confirmación del alta de Profesor

El sistema SHALL registrar al Profesor activo y SHALL usar el momento del alta si se omite `fechaIngreso`. Si se envía, SHALL aceptar una fecha y hora ISO 8601 con zona y conservar el instante indicado. El alta confirmada SHALL devolver HTTP 201 con `id` y `mensaje` de confirmación. Trazabilidad (HU 17).

#### Scenario: Alta con fecha por defecto

- **GIVEN** un administrador autorizado y datos válidos
- **WHEN** registra un Profesor sin `fechaIngreso`
- **THEN** obtiene HTTP 201 con el id del Profesor y el mensaje «El profesor fue registrado correctamente.»
- **AND** el Profesor queda activo con la fecha de ingreso correspondiente al momento del alta

#### Scenario: Alta con fecha explícita

- **GIVEN** un administrador autorizado y una fecha de ingreso con zona explícita
- **WHEN** registra un Profesor indicando esa fecha
- **THEN** el Profesor queda activo y su fecha de ingreso corresponde al instante enviado

#### Scenario: Fecha explícita inválida

- **GIVEN** un administrador autorizado
- **WHEN** envía `fechaIngreso` nula o inválida
- **THEN** se responde HTTP 400

### Requirement: Conflictos de identidad al dar de alta un Profesor

El alta SHALL devolver HTTP 409 cuando el email ya pertenezca a un Usuario o el documento a otro Profesor, incluso si el duplicado se detecta al guardar. El email se compara sin distinguir mayúsculas ni espacios circundantes, el documento omite espacios circundantes y ambos siguen reservados tras la baja. Trazabilidad (HU 17, RN-25).

#### Scenario: Documento reservado por un Profesor

- **GIVEN** un Profesor existente, activo o dado de baja
- **WHEN** se solicita un alta con su número de documento y un email nuevo
- **THEN** se responde HTTP 409 por documento duplicado y el email nuevo queda libre

#### Scenario: Documento usado por un Alumno

- **GIVEN** un documento usado por un Alumno y disponible entre los Profesores
- **WHEN** se da de alta un Profesor con ese documento y un email libre
- **THEN** el alta se confirma

#### Scenario: Email reservado por un Usuario

- **GIVEN** un Usuario existente, activo o dado de baja
- **WHEN** se solicita el alta con su email y un documento nuevo
- **THEN** se responde HTTP 409 por email duplicado y el documento queda libre

#### Scenario: Conflicto al guardar dos altas concurrentes

- **GIVEN** dos solicitudes que comparten email o documento y pasan la consulta previa
- **WHEN** ambas intentan guardar el alta
- **THEN** se confirma una sola solicitud y la otra recibe HTTP 409 por el dato duplicado
- **AND** la solicitud rechazada no deja una cuenta ni un perfil persistidos

### Requirement: Alta atómica de Profesor y Usuario

El sistema SHALL crear en la misma operación al Profesor y su Usuario con rol Profesor. La credencial inicial SHALL ser el documento registrado como texto, incluidos los ceros iniciales. La respuesta MUST omitir la credencial y su hash. Ambas altas SHALL conservar al actor autenticado y su momento de creación. Trazabilidad (HU 17).

#### Scenario: Inicio de sesión después del alta

- **GIVEN** un alta confirmada
- **WHEN** el Profesor usa su email y su documento registrado para iniciar sesión
- **THEN** puede iniciar sesión con rol Profesor y su cuenta está vinculada al perfil registrado

#### Scenario: Fallo al registrar el Profesor

- **GIVEN** una solicitud válida con email y documento disponibles
- **WHEN** falla la escritura del perfil durante el alta
- **THEN** el alta se rechaza sin dejar un Usuario ni un Profesor creados por esa solicitud
