# Spec Delta

## ADDED Requirements

### Requirement: Eliminar un plan sin entrenamientos asociados

El sistema SHALL exponer `DELETE /api/planes/:planId` para dar de baja lógica un plan del profesor autenticado. MUST registrar la baja con su auditoría sin borrar la fila, MUST responder `204` y MUST excluir el plan de las lecturas habituales. MUST responder `409` cuando el plan tiene entrenamientos asociados (HU 7 y RN-15).

#### Scenario: Eliminación exitosa
- **Given** un plan propio de un alumno asignado, sin entrenamientos asociados
- **When** el profesor lo elimina
- **Then** la API responde `204`
- **And** el plan deja de aparecer en el detalle y en el listado
- **And** la baja queda registrada con su auditoría y la fila no se borra

#### Scenario: Plan con entrenamientos
- **Given** un plan con al menos un entrenamiento asociado
- **When** el profesor intenta eliminarlo
- **Then** la API responde `409` con código `PLAN_CON_ENTRENAMIENTOS`
- **And** el plan permanece disponible

### Requirement: Autorizar la eliminación del plan

La operación SHALL exigir sesión válida, permiso `plan:eliminar` y un profesor activo asignado al alumno del plan. MUST responder `401` sin sesión, `403` sin permiso o sin asignación, y `404` cuando el plan no existe o está dado de baja (HU 7, RN-12, RN-34 y RN-35).

#### Scenario: Sin sesión
- **Given** una petición sin una sesión válida
- **When** se intenta eliminar un plan
- **Then** la API responde `401`

#### Scenario: Sin permiso
- **Given** una sesión válida sin `plan:eliminar`
- **When** intenta eliminar un plan
- **Then** la API responde `403`

#### Scenario: Profesor no asignado
- **Given** un profesor activo y un plan de un alumno que no tiene asignado
- **When** intenta eliminar el plan
- **Then** la API responde `403`

#### Scenario: Plan inexistente o dado de baja
- **Given** un identificador que no corresponde a un plan existente o no dado de baja
- **When** se intenta eliminar
- **Then** la API responde `404`
