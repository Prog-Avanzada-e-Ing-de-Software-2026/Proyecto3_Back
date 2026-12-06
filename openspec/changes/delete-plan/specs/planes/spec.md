# Spec Delta

## ADDED Requirements

### Requirement: Eliminar un plan sin entrenamientos asociados

El sistema SHALL exponer `DELETE /api/planes/:planId` para dar de baja lógica un plan del profesor autenticado. MUST registrar la baja con su auditoría sin borrar la fila, MUST responder `204` y MUST excluir el plan de las lecturas habituales. MUST responder `409` cuando el plan tiene entrenamientos asociados (RN-15, HU 7).

#### Scenario: Eliminación exitosa
- **GIVEN** un plan propio de un alumno asignado, sin entrenamientos asociados
- **WHEN** el profesor lo elimina
- **THEN** la API responde `204`
- **AND** el plan deja de aparecer en el detalle y en el listado
- **AND** la baja queda registrada con su auditoría y la fila no se borra

#### Scenario: Plan con entrenamientos
- **GIVEN** un plan con al menos un entrenamiento asociado
- **WHEN** el profesor intenta eliminarlo
- **THEN** la API responde `409` con código `PLAN_CON_ENTRENAMIENTOS`
- **AND** el plan permanece disponible

### Requirement: Autorizar la eliminación del plan

La operación SHALL exigir sesión válida, permiso `plan:eliminar` y un profesor activo asignado al alumno del plan. MUST responder `401` sin sesión, `403` sin permiso o sin asignación, y `404` cuando el plan no existe o está dado de baja (RN-12, RN-34, RN-35).

#### Scenario: Sin sesión
- **GIVEN** una petición sin una sesión válida
- **WHEN** se intenta eliminar un plan
- **THEN** la API responde `401`

#### Scenario: Sin permiso
- **GIVEN** una sesión válida sin `plan:eliminar`
- **WHEN** intenta eliminar un plan
- **THEN** la API responde `403`

#### Scenario: Profesor no asignado
- **GIVEN** un profesor activo y un plan de un alumno que no tiene asignado
- **WHEN** intenta eliminar el plan
- **THEN** la API responde `403`

#### Scenario: Plan inexistente o dado de baja
- **GIVEN** un identificador que no corresponde a un plan existente o no dado de baja
- **WHEN** se intenta eliminar
- **THEN** la API responde `404`
