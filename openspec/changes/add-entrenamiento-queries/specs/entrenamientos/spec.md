# Spec Delta

## Purpose

Permitir que un alumno consulte sus entrenamientos registrados y recupere las series de la última vez que realizó un ejercicio.

## ADDED Requirements

### Requirement: Autorizar las consultas de entrenamientos

El sistema SHALL exigir sesión válida y el permiso `entrenamiento:consultar`. Historial y detalle SHALL aceptar al Alumno activo titular o su Profesor activo asignado. Última carga SHALL aceptar al Alumno activo de la sesión. Una sesión inválida SHALL recibir 401 y el acceso denegado SHALL recibir 403 (HU 9, HU 10, RN-28, RN-34 y RN-35).

#### Scenario: Intentar acceder al historial de otro alumno

- **Given** un alumno activo autenticado con el permiso de consulta
- **When** solicita el listado para el identificador de otro alumno o el detalle de un entrenamiento ajeno existente
- **Then** la API responde `403` e informa que el alumno solo puede consultar sus propios entrenamientos

#### Scenario: Sesión válida sin acceso

- **Given** una sesión válida sin el permiso o sin un perfil habilitado para la operación
- **When** se solicita cualquiera de las tres consultas
- **Then** la API responde `403` con un mensaje que explica la condición que impide el acceso

#### Scenario: Sesión ausente o inválida

- **Given** que la petición carece de una sesión válida
- **When** solicita cualquiera de las tres consultas
- **Then** la API responde `401`

#### Scenario: Alumno sin profesor asignado

- **Given** un alumno activo con el permiso y sin profesor asignado
- **When** solicita su historial, el detalle de un entrenamiento propio o la última carga propia
- **Then** obtiene los resultados que correspondan a la consulta

#### Scenario: Historial de un alumno dado de baja

- **Given** un alumno dado de baja con entrenamientos registrados
- **When** se intenta acceder a su historial en este flujo
- **Then** la API impide el acceso y los entrenamientos quedan conservados

#### Scenario: Profesor consulta un alumno asignado

- **Given** un Profesor activo con permiso y un Alumno activo asignado
- **When** consulta el historial o un entrenamiento de ese Alumno
- **Then** puede recuperar sus entrenamientos
- **And** un Alumno sin esa asignación o dado de baja produce `403`

### Requirement: Listar el historial de entrenamientos

El sistema SHALL exponer `GET /api/entrenamientos/historial/:alumnoId` con página inicial 1 y límite inicial 10. Cada fila SHALL incluir `id`, `fecha` y el `plan` asociado, identificado por su `id` y `numeroPlan`. La respuesta MUST ordenar por fecha descendente y, ante el mismo instante, por identificador descendente (HU 9).

#### Scenario: Mostrar una página del historial propio

- **Given** un alumno autorizado con más de diez entrenamientos propios
- **When** consulta su historial sin parámetros de paginación
- **Then** recibe hasta diez registros en el orden definido, con la fecha, el plan de cada entrenamiento y los metadatos de paginación

#### Scenario: Historial sin coincidencias

- **Given** un alumno autorizado sin entrenamientos dentro del rango consultado
- **When** solicita su historial
- **Then** la API responde `200` con `items: []` y `totalPages: 0`

### Requirement: Validar identificadores y paginación

Las tres consultas SHALL exigir que el identificador de ruta sea un entero positivo. El historial SHALL aceptar `page` como entero positivo y `limit` como entero entre 1 y 100. Los valores inválidos MUST recibir `400` (HU 9 y HU 10).

#### Scenario: Solicitar una consulta con parámetros inválidos

- **Given** una sesión válida con acceso a la operación
- **When** se solicita una consulta con un identificador inválido o se pide el historial con `page` o `limit` fuera del rango admitido
- **Then** la API responde `400`

### Requirement: Acotar el historial por fechas de Argentina

El listado SHALL aceptar `fechaDesde` y `fechaHasta` opcionales e independientes como fechas de calendario `YYYY-MM-DD`. El rango MUST incluir los días de ambos extremos en la zona `America/Argentina/Buenos_Aires`. Una fecha inválida o un rango invertido SHALL recibir `400` (HU 9).

#### Scenario: Incluir los límites del día argentino

- **Given** que el alumno entrenó al principio y al final de un día de Argentina y nuevamente al comenzar el día siguiente
- **When** filtra con el primer día como `fechaDesde` y `fechaHasta`
- **Then** el historial incluye los dos entrenamientos de ese día

#### Scenario: Rechazar un rango inválido

- **Given** un alumno autorizado para su historial
- **When** envía una fecha imposible o una fecha desde posterior a la fecha hasta
- **Then** la API responde `400` e identifica el problema de validación

### Requirement: Consultar el detalle de un entrenamiento autorizado

El sistema SHALL exponer `GET /api/entrenamientos/:entrenamientoId` con fecha, plan, comentario y ejercicios realizados del titular autorizado. Cada ejercicio SHALL incluir `nombre` y `categoria` como texto, `foto` como URL de la foto vigente o `null`, y sus series con `cantidad` y `peso`. Si el entrenamiento no está disponible, la API SHALL responder `404` (HU 9, RN-35 y RN-39).

#### Scenario: Mostrar ejercicios y series con la foto vigente

- **Given** un entrenamiento propio con dos ejercicios y sus series, y uno de esos ejercicios tiene una foto vigente
- **When** el alumno abre el detalle
- **Then** recibe comentario, fecha, plan, nombres y categorías como texto, la URL de la foto vigente y todas las series realizadas
- **And** el ejercicio sin foto presenta `foto: null` y una serie sin peso presenta `peso: null`

#### Scenario: Entrenamiento inexistente

- **Given** un alumno autorizado y un identificador que no corresponde a un entrenamiento disponible
- **When** solicita el detalle
- **Then** la API responde `404`

### Requirement: Consultar la última carga propia de un ejercicio

El sistema SHALL exponer `GET /api/entrenamientos/ultima-carga/:ejercicioId` y resolver al alumno desde la sesión. La respuesta MUST contener la fecha y todas las series de la última vez que ese alumno realizó el ejercicio. Para un ejercicio disponible que nunca realizó SHALL responder `200` con `ultimaCarga: null`. Para un ejercicio no disponible SHALL responder `404` (HU 10 y RN-35).

#### Scenario: Encontrar la última ejecución del ejercicio seleccionado

- **Given** un alumno que selecciona un ejercicio del catálogo y lo realizó en dos entrenamientos
- **And** tiene un entrenamiento posterior sin ese ejercicio y otro alumno también lo realizó
- **When** solicita la última carga por `ejercicioId`
- **Then** recibe `ultimaCarga` con la fecha y todas las series de su propio entrenamiento más reciente que contiene ese ejercicio, incluso si pertenece a un plan anterior

#### Scenario: Ejercicio nunca realizado por el alumno

- **Given** un ejercicio disponible que el alumno autenticado nunca realizó
- **When** consulta la última carga
- **Then** recibe `200` con `ultimaCarga: null`

#### Scenario: Ejercicio no disponible

- **Given** un alumno autorizado y un identificador de ejercicio inexistente o dado de baja
- **When** consulta la última carga
- **Then** la API responde `404`
