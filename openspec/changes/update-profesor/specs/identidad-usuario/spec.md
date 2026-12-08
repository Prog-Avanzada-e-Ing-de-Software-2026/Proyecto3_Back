## ADDED Requirements

### Requirement: Solicitud de edición de Profesor

El sistema SHALL permitir editar profesores activos y dados de baja mediante `PUT /api/profesores/{id}` con el permiso `profesor:editar`. Nombre, email, fecha de nacimiento, documento y teléfono son obligatorios. La fecha de ingreso es opcional y conserva su valor si se omite. La API SHALL validar los formatos del alta y confirmar el éxito con `200`, `id` y `mensaje` (HU 19).

#### Scenario: Edición válida

- **GIVEN** un Profesor activo
- **WHEN** un administrador autorizado envía datos válidos, incluida una nueva fecha de ingreso
- **THEN** se observan los valores nuevos y la respuesta indica que el Profesor fue modificado correctamente

#### Scenario: Fecha de ingreso omitida

- **WHEN** el administrador envía una edición válida sin fecha de ingreso
- **THEN** se conserva la fecha ya registrada

#### Scenario: Edición de un Profesor dado de baja

- **GIVEN** un Profesor y su Usuario asociado dados de baja
- **WHEN** un actor con permiso de edición envía datos válidos y un email disponible
- **THEN** la API responde `200` y actualiza los datos del Profesor y el email de su Usuario
- **AND** ambos conservan su estado de baja y los datos de auditoría de esa baja

#### Scenario: Datos incompletos o inválidos

- **WHEN** se omite un campo obligatorio o se envía un valor inválido
- **THEN** la API responde `400` y conserva los datos existentes

#### Scenario: Profesor inexistente

- **WHEN** un actor autorizado solicita editar un identificador válido inexistente
- **THEN** la API responde `404`

#### Scenario: Falta de autorización

- **WHEN** una solicitud de edición carece de sesión válida o del permiso `profesor:editar`
- **THEN** la API responde `401` si falta una sesión válida o `403` si el actor carece de autorización

#### Scenario: Permiso concedido a otro rol

- **GIVEN** un Usuario autenticado con el permiso `profesor:editar`
- **WHEN** envía datos válidos para editar un Profesor existente
- **THEN** la API acepta la edición con independencia del nombre del Rol del actor

### Requirement: Unicidad al editar Profesor

El sistema SHALL rechazar con `409` el documento que pertenezca a otro Profesor o el email normalizado que pertenezca a otro Usuario, incluyendo registros dados de baja. SHALL permitir conservar los valores del propio perfil y usar un documento que solo pertenezca a un Alumno (HU 19, RN-25 y RN-32).

#### Scenario: Documento y email del propio Profesor

- **WHEN** el administrador corrige el teléfono y conserva el documento y el email actuales
- **THEN** se acepta la edición

#### Scenario: Documento o email reservados

- **WHEN** el administrador usa el documento de otro Profesor o el email de otro Usuario aunque difiera en mayúsculas o espacios externos
- **THEN** la API responde `409` y la edición no se guarda

#### Scenario: Documento compartido con un Alumno

- **WHEN** se edita el documento de un Profesor para usar uno que solo tiene registrado un Alumno
- **THEN** se acepta la edición

### Requirement: Actualización atómica del email del Profesor

La edición SHALL guardar juntos los cambios al Profesor y al email de su Usuario asociado. El nuevo email SHALL identificar la cuenta y permitir el acceso con la contraseña existente cuando la cuenta esté activa. La edición SHALL registrar la auditoría del Profesor y auditar al Usuario cuando cambie su email (HU 19, RN-32).

#### Scenario: Nuevo email de acceso

- **GIVEN** un Profesor con su Usuario activo
- **WHEN** el administrador reemplaza el email por uno disponible
- **THEN** el Profesor puede iniciar sesión con el nuevo email y su contraseña existente
- **AND** el email anterior deja de identificar a ese Usuario

#### Scenario: Conflicto concurrente

- **WHEN** dos operaciones intentan asignar el mismo documento a profesores distintos o el mismo email a usuarios distintos
- **THEN** solo una puede guardar ese valor y la otra recibe `409` sin cambios parciales en el perfil ni en su Usuario
