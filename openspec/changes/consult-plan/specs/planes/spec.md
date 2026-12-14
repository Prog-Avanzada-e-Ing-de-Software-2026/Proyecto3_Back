# Spec Delta

## Purpose

Consultar el plan de entrenamiento que abarca la fecha actual para el alumno titular o su profesor asignado.

## ADDED Requirements

### Requirement: Consultar el plan vigente de un alumno

El sistema SHALL exponer `GET /api/planes/vigente/:alumnoId`, que devuelve el plan no dado de baja del alumno cuyas fechas `fechaDesde` y `fechaHasta` incluyen la fecha actual en `America/Argentina/Buenos_Aires`. La respuesta MUST incluir `id`, `numeroPlan`, `objetivo` con `id` y `nombre`, `fechaDesde`, `fechaHasta`, `fechaRegistro`, `comentario`, `alumno` con `id` y `nombre`, `profesorId`, `movilidad`, `core`, `dias` y `prescripcionesSemanales` (HU 3).

#### Scenario: Obtener el plan que abarca la fecha actual

- **GIVEN** un alumno con un plan no dado de baja cuyas fechas incluyen la fecha actual
- **WHEN** se consulta su plan vigente
- **THEN** la API responde `200` con los datos del plan, sus bloques, sus días y sus prescripciones semanales

#### Scenario: Informar la ausencia de plan vigente

- **GIVEN** un alumno sin un plan que abarque la fecha actual
- **WHEN** se consulta su plan vigente
- **THEN** la API responde `404` e informa que no hay plan vigente

#### Scenario: Profesor consulta un alumno dado de baja

- **GIVEN** un profesor asignado a un alumno dado de baja
- **WHEN** consulta el plan vigente de ese alumno
- **THEN** la API responde `200` si tiene un plan vigente o `404` si no lo tiene
- **AND** el alumno inactivo no puede acceder a la aplicación

#### Scenario: No devolver planes finalizados ni futuros

- **GIVEN** un alumno con un plan finalizado y otro futuro, ninguno vigente
- **WHEN** se consulta su plan vigente
- **THEN** la API responde `404`

#### Scenario: Incluir los extremos del rango

- **GIVEN** un plan cuya `fechaDesde` o `fechaHasta` es igual a la fecha actual
- **WHEN** se consulta el plan vigente del alumno
- **THEN** el plan se devuelve

### Requirement: Autorizar la consulta del plan

La operación SHALL exigir una sesión válida y el permiso `plan:consultar`. El `Alumno` activo SHALL consultar solo su propio plan, incluso si no tiene profesor asignado. El `Profesor` activo SHALL consultar solo el plan de un alumno que tenga asignado, aunque el alumno esté inactivo o dado de baja. Una sesión ausente o inválida MUST responder `401`; la falta de permiso, un perfil inactivo, un alumno ajeno o un profesor no asignado MUST responder `403` (HU 3, RN-28, RN-34 y RN-35).

#### Scenario: Alumno consulta su propio plan

- **GIVEN** un alumno activo autenticado con el permiso y un plan vigente propio
- **WHEN** consulta su plan vigente
- **THEN** la API responde `200`

#### Scenario: Alumno sin profesor asignado

- **GIVEN** un alumno activo sin profesor asignado y con un plan vigente
- **WHEN** consulta su propio plan vigente
- **THEN** la API responde `200`

#### Scenario: Alumno consulta el plan de otro alumno

- **GIVEN** un alumno activo autenticado y el identificador de otro alumno
- **WHEN** solicita el plan vigente del otro alumno
- **THEN** la API responde `403`

#### Scenario: Profesor consulta un alumno asignado

- **GIVEN** un profesor activo con el permiso y un alumno activo asignado con plan vigente
- **WHEN** consulta el plan vigente de ese alumno
- **THEN** la API responde `200`

#### Scenario: Profesor consulta un alumno no asignado

- **GIVEN** un profesor activo y un alumno que no tiene asignado
- **WHEN** consulta el plan vigente de ese alumno
- **THEN** la API responde `403`

#### Scenario: Sesión válida sin permiso

- **GIVEN** una sesión válida cuyo rol no tiene `plan:consultar`
- **WHEN** consulta el plan vigente de un alumno
- **THEN** la API responde `403`

#### Scenario: Perfil inactivo

- **GIVEN** un usuario sin perfil activo de alumno o profesor
- **WHEN** consulta el plan vigente de un alumno
- **THEN** la API responde `403`

#### Scenario: Sesión ausente o inválida

- **GIVEN** una petición sin sesión válida
- **WHEN** consulta el plan vigente de un alumno
- **THEN** la API responde `401`

### Requirement: Devolver la estructura del plan y la foto vigente

La respuesta MUST ordenar los días y sus ejercicios por `orden` ascendente y las prescripciones por `nroSemana` ascendente. Cada ejercicio MUST incluir `ejercicioId`, `nombre`, `orden` y `foto`, con la URL firmada vigente o `null` cuando el ejercicio no tenga foto (HU 3 y RN-39).

#### Scenario: Orden estable de bloques y prescripciones

- **GIVEN** un plan con varios días, ejercicios y semanas
- **WHEN** se consulta el plan vigente
- **THEN** los días y ejercicios aparecen ordenados por `orden` y las prescripciones por `nroSemana`

#### Scenario: Ejercicio sin foto

- **GIVEN** un plan con un ejercicio sin foto
- **WHEN** se consulta el plan vigente
- **THEN** ese ejercicio incluye `foto: null` y el resto conserva su URL firmada
