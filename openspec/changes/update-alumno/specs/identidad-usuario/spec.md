## ADDED Requirements

### Requirement: Solicitud de edición de Alumno

El sistema SHALL permitir editar alumnos activos y dados de baja mediante `PUT /api/alumnos/{id}` con el permiso `alumno:editar`. Nombre, email, fecha de nacimiento, documento y teléfono son obligatorios; la fecha de ingreso y las observaciones son opcionales. La API SHALL validar los formatos del alta, MUST rechazar el cambio del Profesor asignado y SHALL confirmar el éxito con `200`, `id` y `mensaje` (HU 18).

#### Scenario: Edición válida

- **GIVEN** un Alumno activo con datos registrados
- **WHEN** un administrador autorizado envía datos válidos con una nueva fecha de ingreso y nuevas observaciones
- **THEN** se observan los valores nuevos y la respuesta indica que el Alumno fue modificado correctamente

#### Scenario: Fecha de ingreso omitida

- **WHEN** el administrador envía una edición válida sin fecha de ingreso
- **THEN** se conserva la fecha de ingreso ya registrada

#### Scenario: Observaciones omitidas o eliminadas

- **WHEN** el administrador envía una edición válida sin observaciones
- **THEN** se conserva el valor registrado
- **AND** cuando las envía como `null`, el Alumno queda sin observaciones

#### Scenario: Edición de un Alumno dado de baja

- **GIVEN** un Alumno y su Usuario asociado dados de baja
- **WHEN** un actor con permiso de edición envía datos válidos y un email disponible
- **THEN** la API responde `200` y actualiza los datos del Alumno y el email de su Usuario
- **AND** ambos conservan su estado de baja y los datos de auditoría de esa baja

#### Scenario: Intento de cambiar el Profesor asignado

- **WHEN** una solicitud de edición envía `profesorId`, `profesorAsignado`, `activo`, `password` o cualquier campo ajeno al contrato
- **THEN** la API responde `400` y conserva el Profesor asignado y los demás atributos existentes

#### Scenario: Datos incompletos o inválidos

- **WHEN** se omite un campo obligatorio o se envía un valor inválido
- **THEN** la API responde `400` y conserva los datos existentes

#### Scenario: Alumno inexistente

- **WHEN** un actor autorizado solicita editar un identificador válido inexistente
- **THEN** la API responde `404`

#### Scenario: Falta de autorización

- **WHEN** una solicitud de edición carece de sesión válida o del permiso `alumno:editar`
- **THEN** la API responde `401` si falta una sesión válida o `403` si el actor carece de autorización

### Requirement: Datos editables y atributos protegidos

La edición SHALL modificar únicamente nombre, fecha de nacimiento, número de documento, número de teléfono, fecha de ingreso, observaciones y la auditoría de modificación del Alumno, junto con el email de su Usuario. El número de documento MUST NOT modificar la contraseña, las credenciales ni disparar una restauración de contraseña. El Profesor asignado, el rol, el estado de actividad, los datos de alta y los datos de baja MUST NOT cambiar por esta operación (HU 18).

#### Scenario: Documento corregido sin cambio de credenciales

- **GIVEN** un Alumno con una contraseña ya establecida
- **WHEN** el administrador corrige el número de documento
- **THEN** el documento se actualiza y el Alumno conserva su contraseña y credenciales existentes

#### Scenario: Estado y asignación conservados

- **WHEN** se edita un Alumno activo o dado de baja
- **THEN** el estado de actividad, el Profesor asignado, el rol y los datos de alta y baja permanecen sin cambios

### Requirement: Unicidad de documento y email al editar Alumno

El sistema SHALL rechazar con `409` el documento que pertenezca a otro Alumno o el email normalizado que pertenezca a otro Usuario, incluyendo registros dados de baja. SHALL permitir conservar los valores del propio Alumno y usar un documento que solo pertenezca a un Profesor (HU 18; RN-25).

#### Scenario: Documento y email del propio Alumno

- **WHEN** el administrador corrige el teléfono y conserva el documento y el email actuales
- **THEN** se acepta la edición

#### Scenario: Documento o email reservados

- **WHEN** el administrador usa el documento de otro Alumno o el email de otro Usuario aunque difiera en mayúsculas o espacios externos
- **THEN** la API responde `409` y la edición no se guarda

#### Scenario: Documento compartido con un Profesor

- **WHEN** se edita el documento de un Alumno para usar uno que solo tiene registrado un Profesor
- **THEN** se acepta la edición

### Requirement: Actualización atómica del Alumno y su Usuario

La edición SHALL guardar juntos los cambios al Alumno y al email de su Usuario asociado. El nuevo email SHALL identificar la cuenta y permitir el acceso con la contraseña existente cuando la cuenta esté activa. La edición SHALL registrar la auditoría de modificación del Alumno y auditar al Usuario cuando cambie su email (HU 18).

#### Scenario: Nuevo email de acceso

- **GIVEN** un Alumno con su Usuario activo
- **WHEN** el administrador reemplaza el email por uno disponible
- **THEN** el Alumno puede iniciar sesión con el nuevo email y su contraseña existente
- **AND** el email anterior deja de identificar a ese Usuario

#### Scenario: Reversión ante un conflicto

- **WHEN** la escritura falla por un conflicto de unicidad o por la desaparición del Alumno
- **THEN** no se guarda ningún cambio parcial en el perfil ni en su Usuario

#### Scenario: Conflicto concurrente

- **WHEN** dos operaciones intentan asignar el mismo documento a alumnos distintos o el mismo email a usuarios distintos
- **THEN** solo una puede guardar ese valor y la otra recibe `409` sin cambios parciales en el perfil ni en su Usuario

### Requirement: Datos editables en la nómina de alumnos

La consulta `GET /api/alumnos/nomina` SHALL exponer la fecha de ingreso en ISO-8601 con zona y las observaciones de cada Alumno, preservando `null` cuando no tiene observaciones. La ampliación MUST conservar los filtros, el orden, la paginación, los campos existentes y el permiso de consulta de la nómina (HU 18; HU 25).

#### Scenario: Fila de nómina con datos editables

- **GIVEN** un Alumno con fecha de ingreso y observaciones registradas
- **WHEN** se consulta la nómina
- **THEN** su fila incluye la fecha de ingreso en ISO-8601 con zona y las observaciones

#### Scenario: Alumno sin observaciones

- **GIVEN** un Alumno sin observaciones registradas
- **WHEN** se consulta la nómina
- **THEN** su fila informa `observaciones` como `null`

#### Scenario: Contrato existente preservado

- **WHEN** se aplican los filtros, el orden y la paginación existentes de la nómina
- **THEN** el resultado conserva el mismo comportamiento y los mismos campos que antes de la ampliación, además de los dos campos nuevos
