# Spec Delta

## ADDED Requirements

### Requirement: Modificar un plan de un alumno asignado

El sistema SHALL exponer `PUT /api/planes/:planId` para modificar un plan del profesor autenticado. SHALL aceptar `fechaDesde`, `cantidadSemanas`, `objetivoId`, `comentario`, `movilidad`, `core`, `dias` y `prescripcionesSemanales`, aplicar las validaciones del alta, recalcular `fechaHasta` y responder `200` con el detalle. MUST conservar `numeroPlan`, `alumno`, `fechaRegistro` y los entrenamientos (HU 6, RN-02, RN-03, RN-04, RN-05, RN-06, RN-07, RN-08 y RN-09).

#### Scenario: Modificación exitosa
- **Given** el plan #5 de #44 (11-16..12-13, 4 semanas, entrenamiento #101)
- **When** el profesor #7 envía `fechaDesde: 2026-11-16`, `cantidadSemanas: 6`, `objetivoId: 3` y cambios de bloques
- **Then** la API responde `200` con `fechaHasta: "2026-12-27"`
- **And** `numeroPlan`, `alumno` y `fechaRegistro` no cambian
- **And** el entrenamiento #101 y sus series quedan iguales

#### Scenario: Mismas validaciones que el alta
- **Given** un plan existente
- **When** se intenta modificar con `cantidadSemanas: 3`, un ejercicio repetido en el día o prescripciones incompletas
- **Then** la API responde `400` y no persiste cambios

#### Scenario: No se cambia el alumno ni el número de plan
- **Given** un plan existente
- **When** el cuerpo incluye `alumnoId` o `numeroPlan`
- **Then** la API responde `400` por propiedad no permitida

#### Scenario: Solapamiento excluyendo el propio plan
- **Given** los planes #3 (11-09..12-06) y #4 (12-07..2027-01-03) de #42
- **When** el profesor intenta mover #3 a `11-16..12-27`
- **Then** la API responde `409` con código `PLAN_SOLAPADO`
- **And** si solo cambia el objetivo de #3 manteniendo `11-09..12-06`, responde `200`

### Requirement: Autorizar la modificación del plan

La operación SHALL exigir sesión válida, permiso `plan:editar` y un profesor activo asignado al alumno del plan. MUST responder `401` sin sesión, `403` sin permiso o sin asignación, y `404` cuando el plan no existe o está dado de baja. Un plan finalizado MUST responder `409` y no modificarse (HU 6, RN-12, RN-14, RN-34 y RN-35).

#### Scenario: Plan finalizado
- **Given** el plan #2 de #42 (10-05..11-01)
- **When** el profesor intenta modificarlo
- **Then** la API responde `409` con código `PLAN_FINALIZADO`

#### Scenario: Sin sesión
- **Given** una petición sin una sesión válida
- **When** se intenta modificar un plan
- **Then** la API responde `401`

#### Scenario: Sin permiso
- **Given** una sesión válida sin `plan:editar`
- **When** intenta modificar un plan
- **Then** la API responde `403`

#### Scenario: Profesor no asignado
- **Given** un profesor activo y un plan de un alumno que no tiene asignado
- **When** intenta modificarlo
- **Then** la API responde `403`

#### Scenario: Plan inexistente o dado de baja
- **Given** un identificador que no corresponde a un plan existente o no dado de baja
- **When** se intenta modificar
- **Then** la API responde `404`

### Requirement: Informar la situación en el detalle del plan

El detalle de un plan SHALL incluir su `situacion` (`finalizado` | `vigente` | `futuro`), calculada a partir de las fechas, para que la interfaz oculte la edición de un plan finalizado (HU 6 y RN-08).

#### Scenario: Detalle de un plan finalizado
- **Given** un plan cuya `fechaHasta` es anterior a hoy
- **When** se consulta su detalle
- **Then** la respuesta incluye `situacion: "finalizado"`

#### Scenario: Detalle de un plan vigente
- **Given** un plan cuyas fechas incluyen la fecha actual
- **When** se consulta su detalle
- **Then** la respuesta incluye `situacion: "vigente"`

### Requirement: Identidad de los días en el detalle del plan

El detalle de un plan SHALL incluir el `id` de cada `DiaDelPlan` para que el cliente pueda reordenarlos conservando su identidad al modificar el plan (HU 6).

#### Scenario: Reordenar días conservando su identidad
- **Given** un plan con al menos dos días y el `id` de cada uno en el detalle
- **When** el profesor reordena los días enviando los mismos `id` en otro orden con `PUT /api/planes/:planId`
- **Then** la API responde `200`
- **And** los `id` de los días se conservan: solo cambia su orden

### Requirement: Resolver las fotos disponibles al modificar un plan

La modificación SHALL conservar las URLs de las fotos que sí se resolvieron cuando el almacenamiento falla para otra foto, y SHALL devolver `null` únicamente para las fotos afectadas por ese fallo. MUST propagar los errores inesperados que no pertenezcan al almacenamiento, sin descartarlos ni convertirlos en fotos ausentes.

#### Scenario: Fallo individual de almacenamiento
- **Given** un plan con varias fotos y un profesor autorizado para modificarlo
- **When** el almacenamiento rechaza la resolución de una foto y resuelve las demás durante una modificación válida
- **Then** la API responde `200` y confirma la modificación
- **And** la foto afectada se devuelve con valor `null`
- **And** las demás fotos conservan las URLs resueltas

#### Scenario: Error inesperado al resolver fotos
- **Given** una modificación válida de un plan con fotos
- **When** la resolución rechaza por un error inesperado que no pertenece al almacenamiento
- **Then** la operación se rechaza propagando el error
- **And** no se confirma la modificación del plan

