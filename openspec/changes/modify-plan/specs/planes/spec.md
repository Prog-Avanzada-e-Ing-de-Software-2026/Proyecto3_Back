# Spec Delta

## ADDED Requirements

### Requirement: Modificar un plan de un alumno asignado

El sistema SHALL exponer `PUT /api/planes/:planId` para modificar un plan del profesor autenticado. SHALL aceptar `fechaDesde`, `cantidadSemanas`, `objetivoId`, `comentario`, `movilidad`, `core`, `dias` y `prescripcionesSemanales`, aplicar las validaciones del alta, recalcular `fechaHasta` y responder `200` con el detalle. MUST conservar `numeroPlan`, `alumno`, `fechaRegistro` y los entrenamientos. Trazabilidad: HU 6, RN-02 a RN-09.

#### Scenario: Modificación exitosa
- **GIVEN** el plan #5 de #44 (11-16..12-13, 4 semanas, entrenamiento #101)
- **WHEN** el profesor #7 envía `fechaDesde: 2026-11-16`, `cantidadSemanas: 6`, `objetivoId: 3` y cambios de bloques
- **THEN** la API responde `200` con `fechaHasta: "2026-12-27"`
- **AND** `numeroPlan`, `alumno` y `fechaRegistro` no cambian
- **AND** el entrenamiento #101 y sus series quedan iguales

#### Scenario: Mismas validaciones que el alta
- **GIVEN** un plan existente
- **WHEN** se intenta modificar con `cantidadSemanas: 3`, un ejercicio repetido en el día o prescripciones incompletas
- **THEN** la API responde `400` y no persiste cambios

#### Scenario: No se cambia el alumno ni el número de plan
- **GIVEN** un plan existente
- **WHEN** el cuerpo incluye `alumnoId` o `numeroPlan`
- **THEN** la API responde `400` por propiedad no permitida

#### Scenario: Solapamiento excluyendo el propio plan
- **GIVEN** los planes #3 (11-09..12-06) y #4 (12-07..2027-01-03) de #42
- **WHEN** el profesor intenta mover #3 a `11-16..12-27`
- **THEN** la API responde `409` con código `PLAN_SOLAPADO`
- **AND** si solo cambia el objetivo de #3 manteniendo `11-09..12-06`, responde `200`

### Requirement: Autorizar la modificación del plan

La operación SHALL exigir sesión válida, permiso `plan:editar` y un profesor activo asignado al alumno del plan. MUST responder `401` sin sesión, `403` sin permiso o sin asignación, y `404` cuando el plan no existe o está dado de baja. Un plan finalizado MUST responder `409` y no modificarse. Trazabilidad: HU 6, RN-12, RN-14, RN-34 y RN-35.

#### Scenario: Plan finalizado
- **GIVEN** el plan #2 de #42 (10-05..11-01)
- **WHEN** el profesor intenta modificarlo
- **THEN** la API responde `409` con código `PLAN_FINALIZADO`

#### Scenario: Sin sesión
- **GIVEN** una petición sin una sesión válida
- **WHEN** se intenta modificar un plan
- **THEN** la API responde `401`

#### Scenario: Sin permiso
- **GIVEN** una sesión válida sin `plan:editar`
- **WHEN** intenta modificar un plan
- **THEN** la API responde `403`

#### Scenario: Profesor no asignado
- **GIVEN** un profesor activo y un plan de un alumno que no tiene asignado
- **WHEN** intenta modificarlo
- **THEN** la API responde `403`

#### Scenario: Plan inexistente o dado de baja
- **GIVEN** un identificador que no corresponde a un plan existente o no dado de baja
- **WHEN** se intenta modificar
- **THEN** la API responde `404`

### Requirement: Informar la situación en el detalle del plan

El detalle de un plan SHALL incluir su `situacion` (`finalizado` | `vigente` | `futuro`), calculada a partir de las fechas, para que la interfaz oculte la edición de un plan finalizado. Trazabilidad: HU 6 y RN-08.

#### Scenario: Detalle de un plan finalizado
- **GIVEN** un plan cuya `fechaHasta` es anterior a hoy
- **WHEN** se consulta su detalle
- **THEN** la respuesta incluye `situacion: "finalizado"`

#### Scenario: Detalle de un plan vigente
- **GIVEN** un plan cuyas fechas incluyen la fecha actual
- **WHEN** se consulta su detalle
- **THEN** la respuesta incluye `situacion: "vigente"`
