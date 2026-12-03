## ADDED Requirements

### Requirement: Solicitud pública de restauración sin revelar la cuenta

Para la HU 15, `POST /api/auth/password-reset/request` SHALL aceptar `email` sin sesión. Una solicitud válida admitida SHALL devolver `202` y la misma respuesta sin distinguir email no registrado, cuenta no habilitada, ni resultado del envío. Su respuesta MUST NOT esperar trabajo que dependa de la existencia de la cuenta. La validación de formato SHALL usar el contrato HTTP común.

#### Scenario: Misma respuesta para una cuenta elegible, ausente o inhabilitada

- **GIVEN** tres emails válidos: uno de una cuenta habilitada, uno no registrado y uno asociado a un usuario o rol dado de baja
- **WHEN** se solicita la restauración de cada uno
- **THEN** las tres solicitudes devuelven `202` con el mismo cuerpo: `{"message":"Si el email corresponde a una cuenta habilitada, recibirás un enlace para restaurar tu contraseña."}`
- **AND** solo se emite un enlace para la cuenta habilitada

#### Scenario: Envío lento o fallido

- **GIVEN** que el correo de una solicitud admitida para una cuenta habilitada demora o falla
- **WHEN** se procesa la solicitud
- **THEN** el resultado SMTP no demora ni cambia el estado ni el cuerpo HTTP de aceptación

#### Scenario: Email inválido o propiedad ajena al contrato

- **GIVEN** un email ausente o sin formato válido, o un cuerpo con una propiedad no admitida
- **WHEN** se solicita la restauración
- **THEN** la API responde `400` según el contrato común y no emite un enlace

### Requirement: Enlace de restauración con vigencia configurable

Para la HU 15, el sistema SHALL emitir un enlace por correo solo a un usuario habilitado para iniciar sesión. MUST mantener como máximo un enlace utilizable por usuario y conservar solo un hash del token, nunca su valor original. El plazo informado en el correo SHALL coincidir con la vigencia configurada para ese enlace.

#### Scenario: Emisión de enlace con plazo coherente

- **GIVEN** un usuario habilitado y una vigencia configurada de 1200 segundos
- **WHEN** se emite un enlace
- **THEN** el correo se dirige al email registrado e informa 20 minutos
- **AND** el vencimiento es 1200 segundos después de la emisión y la persistencia no contiene el token original

#### Scenario: Vigencia inválida

- **GIVEN** que falta la vigencia requerida o que su valor no es un entero positivo representable
- **WHEN** se activa el flujo de restauración
- **THEN** la activación falla indicando la configuración inválida y no se emite un enlace

#### Scenario: Nueva emisión y cambio posterior de configuración

- **GIVEN** un usuario con un enlace pendiente
- **WHEN** se cambia el plazo configurado y se emite otro enlace para ese usuario
- **THEN** el enlace anterior deja de ser utilizable y el nuevo usa el plazo configurado al emitirlo
- **AND** el cambio de configuración por sí solo no recalcula el vencimiento de los enlaces ya emitidos

#### Scenario: Apertura del enlace

- **GIVEN** un enlace emitido y vigente
- **WHEN** se abre la pantalla de restauración sin enviar una contraseña nueva
- **THEN** no cambia la contraseña ni se consume el token

### Requirement: Confirmación y consumo atómico de la restauración

Para la HU 15, `POST /api/auth/password-reset/confirm` SHALL aceptar `token` y `newPassword` sin sesión. Solo una cuenta que siga habilitada y un token correspondiente a su enlace vigente no consumido habilitan el cambio. El sistema SHALL cambiar la contraseña y consumir el enlace juntos o no hacer ninguno de los dos cambios.

#### Scenario: Confirmación exitosa

- **GIVEN** un enlace vigente de una cuenta habilitada y una contraseña nueva válida
- **WHEN** se confirma la restauración
- **THEN** la API devuelve `204` sin emitir nuevas cookies de sesión
- **AND** la contraseña anterior deja de autenticar, la nueva permite iniciar sesión y el enlace queda inutilizable

#### Scenario: Enlace no utilizable

- **GIVEN** un token desconocido, vencido, reemplazado o consumido, o una cuenta que dejó de estar habilitada
- **WHEN** se intenta confirmar la restauración
- **THEN** la API devuelve `400`, código `TOKEN_RESTAURACION_INVALIDO` y mensaje genérico, sin cambiar la contraseña ni la auditoría

#### Scenario: Dos confirmaciones concurrentes del mismo enlace

- **GIVEN** un enlace vigente y dos confirmaciones concurrentes con contraseñas nuevas distintas
- **WHEN** ambas intentan usar el mismo token
- **THEN** solo una cambia la contraseña y consume el token
- **AND** la otra devuelve el mismo error de token no utilizable

#### Scenario: Falla en la escritura

- **GIVEN** un enlace vigente y un fallo al persistir el cambio
- **WHEN** se confirma la restauración
- **THEN** la escritura se revierte: la contraseña y la auditoría anteriores quedan intactas y el enlace conserva su vencimiento sin consumirse

#### Scenario: Confirmación con formato de entrada inválido

- **GIVEN** que falta el token o la contraseña, alguno tiene tipo inválido o el cuerpo agrega un actor
- **WHEN** se confirma la restauración
- **THEN** la API devuelve `400` por validación sin cambiar la contraseña ni consumir el enlace

#### Scenario: Contraseña que no cumple la regla de credencial

- **GIVEN** un enlace vigente y una contraseña nueva que no cumple la regla de credencial vigente
- **WHEN** se confirma la restauración
- **THEN** la respuesta informa la validación según el contrato común y no cambia la contraseña ni consume el enlace

## MODIFIED Requirements

### Requirement: Auditoría de alta, edición y baja

Toda alta, edición y baja de una entidad persistente del modelo de identidad SHALL registrar al actor y el momento de la operación, MUST NOT aceptar al actor desde la entrada del cliente, MUST NOT modificar los datos de alta una vez escritos, y el último responsable de una fila SHALL ser el autor de su última edición o, si nunca se editó, el autor de su alta. Excepción de la HU 15: emitir o reemplazar un enlace de restauración MUST NOT modificar la auditoría de `Usuario`.

#### Scenario: Alta registra autor y momento

- **WHEN** se crea un `Profesor` en el contexto de un actor identificado
- **THEN** el registro conserva ese actor como autor del alta y el momento en que ocurrió

#### Scenario: Actor enviado por el cliente

- **WHEN** una operación de alta incluye un actor en su entrada de cliente
- **THEN** ese valor se ignora y se registra el actor del contexto de autenticación

#### Scenario: Edición posterior

- **WHEN** se edita un registro creado por un actor y la edición la ejecuta otro
- **THEN** el último responsable pasa a ser el autor de la edición y los datos de alta permanecen intactos

#### Scenario: Cambio en la asignación de permisos de un rol

- **WHEN** se modifica el conjunto de permisos de un rol
- **THEN** el rol registra al actor y el momento de esa edición como cualquier otra modificación

#### Scenario: Solicitud de restauración sin atribuir identidad

- **GIVEN** una cuenta habilitada con datos de auditoría previos
- **WHEN** se emite o reemplaza su enlace de restauración
- **THEN** sus seis campos de auditoría y su contraseña quedan intactos

#### Scenario: Auditoría del cambio de contraseña

- **GIVEN** un token vigente que acredita la restauración para un `Usuario`
- **WHEN** se confirma correctamente el cambio de contraseña
- **THEN** la auditoría registra el identificador de ese `Usuario` como actor y el momento del cambio
- **AND** solo se modifican los campos de auditoría de edición y quedan intactos los de alta y baja
