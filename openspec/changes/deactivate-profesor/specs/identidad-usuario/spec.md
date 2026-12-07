# Spec Delta

## ADDED Requirements

### Requirement: Baja administrativa de Profesor

El sistema SHALL permitir dar de baja a un Profesor activo mediante `DELETE /api/profesores/:id` con el permiso efectivo `profesor:eliminar`. El comando MUST NOT consumir un cuerpo y SHALL responder `204` sin contenido si se completa. (HU 21)

#### Scenario: Baja autorizada sin alumnos asignados

- **GIVEN** un Profesor activo sin alumnos asignados y un actor con el permiso efectivo
- **WHEN** el actor solicita la baja
- **THEN** recibe `204` sin cuerpo y el Profesor queda dado de baja

#### Scenario: Acceso no autorizado

- **GIVEN** una solicitud sin sesión válida o una sesión válida sin el permiso efectivo
- **WHEN** se solicita la baja
- **THEN** el sistema responde `401` o `403`, respectivamente, sin modificar los registros

#### Scenario: Identificador inválido o inexistente

- **GIVEN** un actor autorizado y un identificador inválido o que no corresponde a ningún Profesor
- **WHEN** el actor solicita la baja
- **THEN** el sistema responde `400` o `404`, respectivamente, sin modificar los registros

#### Scenario: Profesor ya dado de baja

- **GIVEN** un actor autorizado y un Profesor ya dado de baja
- **WHEN** el actor solicita la baja nuevamente
- **THEN** el sistema responde `409` sin sobrescribir el registro de la baja original

### Requirement: Baja conjunta de Profesor, cuenta y asignaciones

La baja SHALL desactivar al Profesor y dar de baja a su Usuario vinculado con el mismo actor autenticado e instante. El sistema SHALL quitar todas las asignaciones a ese Profesor sin cambiar el estado ni los datos de baja de los alumnos. Si la operación no puede completarse, MUST NOT persistir cambios parciales. La consistencia es una precondición: un Profesor activo SHALL tener su Usuario activo, porque la baja de la cuenta es conjunta. (HU 21; RN-27, RN-34)

#### Scenario: Baja con alumnos activos e inactivos asignados

- **GIVEN** un Profesor activo con alumnos activos e inactivos asignados y otros alumnos ajenos a esas asignaciones
- **WHEN** se completa la baja
- **THEN** el Profesor y su Usuario quedan dados de baja con el mismo actor e instante, y solo los alumnos asignados pierden ese vínculo y registran la edición, sin cambios en su estado ni en sus datos de alta o baja

#### Scenario: Acceso posterior a la baja

- **GIVEN** un Profesor dado de baja que tenía una sesión emitida antes de la operación
- **WHEN** intenta iniciar sesión, renovar la sesión o acceder a una ruta protegida
- **THEN** el sistema rechaza las tres operaciones

#### Scenario: Falla de una escritura

- **GIVEN** un Profesor activo con una cuenta activa y alumnos asignados
- **WHEN** una escritura de la baja falla
- **THEN** el perfil, la cuenta, las asignaciones y su auditoría conservan sus valores anteriores

#### Scenario: Solicitudes concurrentes de baja

- **GIVEN** dos actores autorizados que solicitan la baja del mismo Profesor activo
- **WHEN** se procesan las dos solicitudes
- **THEN** solo una completa la baja y la otra recibe `409` sin sobrescribir la auditoría de la primera

### Requirement: Continuidad de los alumnos e historial tras la baja de Profesor

La baja SHALL conservar planes, entrenamientos y su autoría. Los alumnos activos que queden sin profesor asignado SHALL poder seguir consultando su propio plan y entrenando. (HU 21; RN-27, RN-28, RN-35)

#### Scenario: Alumno activo sin profesor después de la baja

- **GIVEN** un Alumno activo con un plan elaborado por el Profesor que se da de baja y con entrenamientos registrados
- **WHEN** la baja se completa
- **THEN** el Alumno queda sin profesor asignado, puede consultar su propio plan y continuar entrenando, y se conservan el historial y la autoría del plan
