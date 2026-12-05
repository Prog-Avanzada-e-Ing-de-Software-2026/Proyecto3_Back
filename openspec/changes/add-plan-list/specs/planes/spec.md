# Spec Delta

## ADDED Requirements

### Requirement: Listar los planes del actor

El sistema SHALL exponer `GET /api/planes` para que un profesor consulte los planes de sus alumnos asignados y un alumno consulte los propios. La respuesta SHALL ser paginada con `page` y `limit` y MUST excluir los planes dados de baja y los de alumnos ajenos. Un `alumnoId` inexistente MUST responder `404`. Cada fila SHALL incluir `id`, `numeroPlan`, `objetivo`, `alumno`, `fechaDesde`, `fechaHasta`, `cantidadSemanas` y `cantidadDias`. Trazabilidad: HU 4 y RN-09.

#### Scenario: Profesor lista los planes de sus alumnos

- **GIVEN** un profesor activo con dos alumnos asignados y planes registrados para ambos
- **WHEN** consulta el listado
- **THEN** recibe únicamente esos planes, con el número, el objetivo, el alumno, el período, las semanas y los días de cada uno

#### Scenario: Alumno lista sus propios planes

- **GIVEN** un alumno activo con planes propios
- **WHEN** consulta el listado
- **THEN** recibe sus planes y no los de otro alumno

#### Scenario: Planes dados de baja o de alumnos ajenos

- **GIVEN** un plan dado de baja y un plan de un alumno no asignado
- **WHEN** el profesor consulta el listado
- **THEN** ninguno de los dos aparece en los resultados ni en el total de páginas

#### Scenario: Paginación y orden estable

- **GIVEN** un profesor con más planes que el límite solicitado
- **WHEN** consulta la primera y la segunda página
- **THEN** no se repiten filas, el total de páginas corresponde al conjunto filtrado y el orden es por `fechaDesde` descendente y, ante empate, por identificador descendente

### Requirement: Limitar el listado general a los planes del profesor

El listado general de un profesor SHALL incluir solo los planes que él autoría, para que la copia del cliente no ofrezca planes de otro profesor. El historial filtrado por `alumnoId` SHALL incluir los planes de cualquier autor. Trazabilidad: RN-13.

#### Scenario: Plan de otro autor para el mismo alumno

- **GIVEN** un plan de un alumno asignado creado por otro profesor
- **WHEN** el profesor consulta el listado general
- **THEN** el plan no aparece
- **AND** aparece al consultar el historial con `alumnoId`

#### Scenario: Alumno inexistente en el historial

- **GIVEN** un `alumnoId` que no corresponde a ningún alumno
- **WHEN** se consulta el historial con ese identificador
- **THEN** la API responde `404`

#### Scenario: Profesor consulta el historial de un alumno inactivo

- **GIVEN** un profesor asignado a un alumno inactivo o dado de baja
- **WHEN** consulta el historial con ese identificador
- **THEN** la API responde `200` con sus planes

### Requirement: Consultar un plan por identificador

El sistema SHALL exponer `GET /api/planes/:planId` para devolver el plan con su objetivo, alumno, profesor autor, bloques de movilidad y core, días con sus ejercicios y prescripciones semanales. La consulta SHALL autorizar al alumno titular o a su profesor asignado y MUST responder `404` cuando el plan no existe o está dado de baja, y `403` cuando el plan pertenece a un alumno ajeno. Trazabilidad: HU 3, HU 4, RN-28, RN-34 y RN-35.

#### Scenario: Profesor consulta un plan de su alumno

- **GIVEN** un profesor activo y un plan de un alumno asignado
- **WHEN** consulta el plan por su identificador
- **THEN** recibe la estructura completa con días, ejercicios y prescripciones ordenados

#### Scenario: Alumno consulta su propio plan por identificador

- **GIVEN** un alumno activo y un plan propio
- **WHEN** consulta el plan por su identificador
- **THEN** la API responde `200` con el detalle

#### Scenario: Profesor consulta el plan de un alumno inactivo

- **GIVEN** un profesor asignado y un plan cuyo alumno está inactivo o dado de baja
- **WHEN** consulta el detalle del plan
- **THEN** la API responde `200` con el detalle

#### Scenario: Plan ajeno

- **GIVEN** un alumno o profesor autenticado y un plan de otro alumno no asignado
- **WHEN** consulta el plan por su identificador
- **THEN** la API responde `403` y no revela los datos del plan

#### Scenario: Plan inexistente o dado de baja

- **GIVEN** un identificador que no corresponde a un plan vigente o no dado de baja
- **WHEN** se consulta el detalle
- **THEN** la API responde `404`

### Requirement: Exigir sesión y permiso de consulta de planes

El listado y el detalle SHALL exigir una sesión válida y el permiso `plan:consultar`. Sin sesión MUST responder `401` y sin el permiso MUST responder `403`. Trazabilidad: HU 3 y HU 4.

#### Scenario: Sin sesión

- **WHEN** se solicita el listado o el detalle sin una sesión vigente
- **THEN** la API responde `401`

#### Scenario: Sin permiso

- **GIVEN** una sesión válida sin `plan:consultar`
- **WHEN** solicita el listado o el detalle
- **THEN** la API responde `403`
