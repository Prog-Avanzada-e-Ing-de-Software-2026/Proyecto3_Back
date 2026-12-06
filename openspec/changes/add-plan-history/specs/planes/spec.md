# Spec Delta

## ADDED Requirements

### Requirement: Consultar el historial de un alumno

El sistema SHALL permitir que un alumno consulte el historial de sus propios planes y que un profesor consulte el de un alumno asignado mediante `GET /api/planes?alumnoId=:alumnoId`. La respuesta SHALL incluir todos los planes no dados de baja, ordenados por `fechaDesde` descendente y luego por identificador descendente. Trazabilidad: HU 4.

#### Scenario: Historial con planes de las tres situaciones

- **GIVEN** un alumno con un plan finalizado, uno vigente y uno futuro
- **WHEN** se consulta su historial
- **THEN** aparecen los tres, del más reciente al más antiguo, con el objetivo, el profesor autor y la situación de cada uno

#### Scenario: Historial vacío

- **GIVEN** un alumno sin planes
- **WHEN** se consulta su historial
- **THEN** la respuesta es una página vacía y no un error

### Requirement: Paginar y describir las filas del historial

La respuesta SHALL aceptar `page` y `limit` con 10 filas por defecto. Cada fila SHALL incluir número de plan, fechas de inicio y fin, objetivo, profesor autor y situación. Trazabilidad: HU 4.

#### Scenario: Paginación

- **GIVEN** un alumno con más de 10 planes
- **WHEN** se consulta la primera y la segunda página
- **THEN** no se repiten filas y el total de páginas corresponde al conjunto filtrado

#### Scenario: Fila completa

- **GIVEN** un plan con objetivo, profesor y fechas
- **WHEN** se consulta el historial
- **THEN** la fila trae número, fechas, objetivo, profesor autor y situación

### Requirement: Calcular la situación del plan

El sistema SHALL calcular la situación de cada plan con la fecha actual en `America/Argentina/Buenos_Aires`: `finalizado` cuando `fechaHasta` es anterior a hoy, `vigente` cuando hoy está entre `fechaDesde` y `fechaHasta` inclusive, y `futuro` cuando `fechaDesde` es posterior a hoy. Trazabilidad: HU 4.

#### Scenario: Extremos inclusivos

- **GIVEN** un plan cuya `fechaDesde` o `fechaHasta` es igual a la fecha actual
- **WHEN** se consulta el historial
- **THEN** la situación del plan es `vigente`

### Requirement: Autorizar el historial

La consulta SHALL exigir una sesión con `plan:consultar` y un perfil activo de alumno o profesor. Un alumno MUST consultar solo su propio historial y un profesor MUST consultar solo el de un alumno que tenga asignado, aunque el alumno esté inactivo o dado de baja. Un alumno ajeno o un profesor no asignado MUST responder `403`; un alumno inexistente MUST responder `404`. Trazabilidad: HU 4, RN-28, RN-34 y RN-35.

#### Scenario: Profesor consulta un alumno asignado

- **GIVEN** un profesor activo y un alumno activo asignado
- **WHEN** consulta el historial con el identificador del alumno
- **THEN** la API responde `200` con sus planes

#### Scenario: Alumno consulta el historial de otro

- **GIVEN** un alumno activo autenticado y el identificador de otro alumno
- **WHEN** solicita el historial
- **THEN** la API responde `403`

#### Scenario: Profesor consulta un alumno no asignado

- **GIVEN** un profesor activo y un alumno que no tiene asignado
- **WHEN** solicita el historial
- **THEN** la API responde `403`

#### Scenario: Alumno inexistente

- **GIVEN** un identificador que no corresponde a un alumno
- **WHEN** se solicita el historial
- **THEN** la API responde `404`

#### Scenario: Profesor consulta un alumno inactivo

- **GIVEN** un profesor asignado a un alumno inactivo o dado de baja
- **WHEN** solicita el historial de ese alumno
- **THEN** la API responde `200` con sus planes

### Requirement: Consultar el detalle de cualquier plan del historial

El sistema SHALL reutilizar `GET /api/planes/:planId` para que el alumno titular o su profesor asignado vean el detalle de cualquier plan del historial, con los bloques, días, prescripciones y la foto vigente de cada ejercicio. Trazabilidad: HU 4 y RN-39.

#### Scenario: Detalle de un plan finalizado

- **GIVEN** un plan finalizado del historial
- **WHEN** se consulta su detalle
- **THEN** la API responde `200` con la misma estructura que la consulta del plan vigente

#### Scenario: Plan de otro alumno

- **GIVEN** un plan de un alumno no asignado
- **WHEN** se consulta su detalle
- **THEN** la API responde `403`
