# Spec Delta

## ADDED Requirements

### Requirement: Acceso al alta de Alumno y al selector de Profesor

El sistema SHALL exigir autenticación y el permiso `alumno:crear` para `POST /api/alumnos`. El rol inicial Administrador SHALL contar con ese permiso y con `profesor:consultar` para buscar profesores activos por nombre en el listado existente (HU 16).

#### Scenario: El administrador busca al profesor activo por nombre
- **GIVEN** un Administrador con los permisos iniciales y profesores activos y dados de baja con nombres coincidentes
- **WHEN** consulta `GET /api/profesores?nombre=Pérez&estado=activo`
- **THEN** el listado paginado incluye únicamente coincidencias activas

#### Scenario: El solicitante no tiene acceso al alta
- **GIVEN** un solicitante sin sesión válida o sin el permiso `alumno:crear`
- **WHEN** solicita el alta de un alumno
- **THEN** recibe `401` si su sesión no es válida o `403` si está autenticado pero le falta el permiso, y no se crea ningún registro

### Requirement: Validación de la solicitud de alta de Alumno

El sistema SHALL exigir `nombre`, `numeroDocumento`, `numeroTelefono`, `fechaNacimiento`, `email` y `profesorId`, y SHALL admitir `observaciones` y `fechaIngreso` como opcionales. Si falta un campo requerido o algún dato no cumple el formato, SHALL responder `400` con el contrato de validación vigente y sin crear registros (HU 16).

#### Scenario: Datos válidos con campos opcionales
- **GIVEN** un nombre no vacío, un DNI de 7 u 8 dígitos como texto, una fecha de nacimiento calendario `YYYY-MM-DD`, un email válido y un profesor identificado por un entero positivo JSON
- **WHEN** se envía un teléfono local o internacional válido, por ejemplo `+54 9 353 4123456`
- **THEN** el formato se acepta y la operación puede continuar aunque se omitan las observaciones o se envíen como `null`
- **AND** si se envía `fechaIngreso`, se acepta un instante ISO 8601 con fecha de calendario, hora y zona explícita, en formato extendido o básico (por ejemplo, `2026-12-09T18:00:00Z` o `20261209T180000Z`)

#### Scenario: Datos inválidos
- **GIVEN** una solicitud con un campo obligatorio ausente, un nombre en blanco, un email inválido, un DNI con separadores internos, un `profesorId` nulo o enviado como texto, o una fecha inválida o sin la zona requerida
- **WHEN** se solicita el alta
- **THEN** se responde `400` y se identifica el campo inválido
- **AND** se aplica el mismo contrato si se envían campos de auditoría o propiedades ajenas a la operación

#### Scenario: Teléfono fuera de formato
- **GIVEN** un teléfono con menos de 7 o más de 15 dígitos, letras, un signo `+` fuera del inicio o separadores no admitidos
- **WHEN** se solicita el alta
- **THEN** se responde `400` identificando `numeroTelefono`
- **AND** en un teléfono válido se admiten espacios, guiones y paréntesis como separadores de presentación

### Requirement: Unicidad de documento y email al dar de alta un Alumno

El sistema SHALL rechazar con `409` un documento ya registrado por un Alumno o un email ya registrado por un Usuario, incluyendo los registros dados de baja. El documento de un Profesor no impide el alta de un Alumno (HU 16; RN-25 y RN-32).

#### Scenario: El documento o el email ya están reservados
- **GIVEN** un Alumno con el mismo documento o un Usuario con el mismo email, aunque estén dados de baja
- **WHEN** se solicita el alta, con o sin espacios exteriores y sin distinguir mayúsculas en el email
- **THEN** se responde `409` con `ALUMNO_DOCUMENTO_DUPLICADO` o `USUARIO_DUPLICADO`, según el conflicto, y no se modifica el registro existente ni se crea otro

#### Scenario: El documento existe solo en un Profesor
- **GIVEN** que el documento solo está registrado por un Profesor y que el email está disponible
- **WHEN** se solicita el alta con un profesor elegible y el resto de los datos válidos
- **THEN** el documento no impide el alta

#### Scenario: Dos altas compiten por la misma identidad
- **GIVEN** dos solicitudes válidas y simultáneas que comparten documento o email
- **WHEN** se procesan ambas
- **THEN** solo se registra un par Alumno–Usuario y la otra solicitud recibe el conflicto de identidad correspondiente

### Requirement: Elegibilidad del Profesor en el alta de Alumno

El sistema SHALL exigir un Profesor activo al registrar un Alumno. SHALL rechazar una asignación inválida sin guardar el Alumno ni su Usuario. La relación puede quedar sin profesor cuando corresponda la baja del Profesor (HU 16; RN-26 y RN-27).

#### Scenario: El profesor no existe
- **GIVEN** un `profesorId` que no corresponde a un Profesor
- **WHEN** se solicita el alta
- **THEN** se responde `404` con `PROFESOR_NO_ENCONTRADO` y no se guarda el Alumno ni su Usuario

#### Scenario: El profesor dejó de estar activo antes de confirmarse el alta
- **GIVEN** un Profesor ya inactivo o cuya baja se confirma antes que el alta
- **WHEN** se solicita el alta con ese profesor
- **THEN** se responde `409` con `PROFESOR_INACTIVO` y no se guarda el Alumno ni su Usuario

#### Scenario: El alta se confirma antes que la baja del Profesor
- **GIVEN** un alta confirmada con un Profesor activo
- **WHEN** se confirma posteriormente la baja de ese Profesor
- **THEN** el Alumno queda sin profesor asignado y conserva su cuenta

### Requirement: Alta atómica del Alumno y su Usuario

El sistema SHALL registrar juntos un Alumno activo y su Usuario con rol Alumno, usando el documento normalizado como contraseña inicial y sin almacenarla en claro. SHALL usar la fecha de ingreso indicada o el instante del alta y SHALL responder `201` después de confirmar ambos registros (HU 16; RN-32 y RN-33).

#### Scenario: Alta exitosa
- **GIVEN** un actor autenticado y habilitado, datos válidos y un Profesor activo
- **WHEN** se registra un alumno
- **THEN** se guarda el Alumno activo con el profesor indicado y el Usuario vinculado con rol Alumno, cuya contraseña inicial corresponde a su DNI conservando sus ceros iniciales
- **AND** ambos registros tienen el mismo instante de creación y el actor de la sesión como creador, y sus campos de edición y baja quedan nulos
- **AND** la fecha de ingreso es el instante indicado o, al omitirlo, el instante de creación
- **AND** la respuesta es `201` con `id` y `mensaje: "El alumno fue registrado correctamente."`, sin credenciales

#### Scenario: No se puede registrar el par
- **GIVEN** que el rol Alumno no está disponible o que falla la escritura de cualquiera de los dos registros
- **WHEN** se solicita el alta
- **THEN** no se confirma ninguno de los dos registros ni se devuelve éxito
- **AND** si falta el rol o no está disponible se responde `404` con `ROL_NO_ENCONTRADO`; un fallo técnico inesperado responde `500` sin exponer detalles internos
