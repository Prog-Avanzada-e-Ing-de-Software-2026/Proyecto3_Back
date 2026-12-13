# Spec Delta

## ADDED Requirements

### Requirement: Listar alumnos sin plan o plan por terminar

El sistema SHALL exponer `GET /api/planes/seguimiento?dias=N`, sin paginación, y responder `200` con `{ items: [{ alumno: { id, nombre }, estado: 'sin_plan' | 'por_terminar', fechaFin: string | null }] }`. Un alumno sin plan vigente hoy SHALL figurar `sin_plan` con `fechaFin: null`, aun teniendo un plan futuro o finalizado; con plan vigente que termina dentro de la ventana inclusiva `hoy..hoy+N` SHALL figurar `por_terminar` con `fechaFin` en su fecha de fin (HU 5 y RN-08).

#### Scenario: Alumno sin plan vigente

- **Given** un alumno activo asignado sin plan vigente y con un plan futuro
- **When** consulta el seguimiento
- **Then** figura `sin_plan` con `fechaFin: null`

#### Scenario: Alumno con plan vigente por terminar

- **Given** un alumno activo asignado cuyo plan vigente termina dentro de N días
- **When** consulta el seguimiento
- **Then** figura `por_terminar` con `fechaFin` igual a la fecha de fin del plan vigente

#### Scenario: Alumno con plan vigente fuera de rango

- **Given** un alumno activo asignado cuyo plan vigente termina después de N días
- **When** consulta el seguimiento
- **Then** no figura en el listado

### Requirement: Validar el parámetro de días

El sistema SHALL aceptar `dias` como entero entre 1 y 365 inclusive, por defecto 7. Un valor igual a 0, negativo o mayor que 365 MUST recibir `400` (HU 5). El máximo 365 está coordinado con el frontend y MUST documentarse en Swagger.

#### Scenario: Días por defecto

- **Given** una sesión autorizada que omite `dias`
- **When** consulta el seguimiento
- **Then** el sistema aplica el valor por defecto 7

#### Scenario: Días inválidos

- **Given** una sesión autorizada
- **When** consulta el seguimiento con `dias=0` o `dias=-1`
- **Then** la API responde `400`

#### Scenario: Días por encima del máximo

- **Given** una sesión autorizada
- **When** consulta el seguimiento con `dias=366`
- **Then** la API responde `400` y explica que el máximo permitido es 365

### Requirement: Excluir alumnos con plan posterior en la semana próxima

El sistema SHALL excluir de `por_terminar` al alumno con un plan posterior que inicia en la semana calendario lunes-domingo inmediatamente siguiente a la finalización de su plan vigente. La exclusión aplica únicamente a `por_terminar`, no a `sin_plan`. Un plan por terminar sin plan posterior en esa semana SHALL figurar `por_terminar` (HU 5, RN-09 y RN-40).

#### Scenario: Plan posterior en la semana próxima

- **Given** un alumno con plan vigente por terminar y un plan futuro que inicia en la semana calendario siguiente
- **When** consulta el seguimiento
- **Then** no figura como `por_terminar`

#### Scenario: Sin plan posterior en la semana próxima

- **Given** un alumno con plan vigente por terminar y sin plan posterior que inicie en la semana siguiente
- **When** consulta el seguimiento
- **Then** figura como `por_terminar`

### Requirement: Restringir el listado a alumnos activos asignados

El sistema SHALL incluir únicamente alumnos activos asignados al profesor autenticado, y SHALL excluir a los dados de baja y a los no asignados (HU 5, RN-26, RN-34 y RN-35).

#### Scenario: Alumno dado de baja

- **Given** un alumno dado de baja sin plan vigente
- **When** consulta el seguimiento
- **Then** no figura en el listado

#### Scenario: Alumno no asignado

- **Given** un alumno activo sin plan vigente asignado a otro profesor
- **When** consulta el seguimiento
- **Then** no figura en el listado

### Requirement: Autorizar la consulta de seguimiento

La operación SHALL exigir sesión válida, permiso `plan:consultar` y profesor activo. MUST responder `401` sin sesión válida y `403` sin el permiso o sin profesor activo (HU 5, RN-34 y RN-35).

#### Scenario: Sin sesión

- **Given** una petición sin una sesión válida
- **When** consulta el seguimiento
- **Then** la API responde `401`

#### Scenario: Sesión válida sin acceso

- **Given** una sesión válida sin `plan:consultar` o cuyo profesor está dado de baja
- **When** consulta el seguimiento
- **Then** la API responde `403`

### Requirement: Informar cuando no hay alumnos

El sistema SHALL responder `200` con `{ items: [] }` cuando no hay alumnos en las condiciones del seguimiento (HU 5).

#### Scenario: Listado vacío

- **Given** un profesor activo autorizado sin alumnos en esas condiciones
- **When** consulta el seguimiento
- **Then** responde `200` con `items: []`

### Requirement: Resolver la ruta de seguimiento antes que el detalle

El sistema MUST resolver `GET /api/planes/seguimiento` antes que `GET /api/planes/:planId`, para que `seguimiento` no sea capturado como identificador de plan (HU 5).

#### Scenario: Seguimiento no capturado como identificador

- **Given** una sesión autorizada
- **When** solicita `GET /api/planes/seguimiento`
- **Then** la API ejecuta el listado de seguimiento y no interpreta `seguimiento` como un `planId`
