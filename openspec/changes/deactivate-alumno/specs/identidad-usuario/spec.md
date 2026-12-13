# Spec Delta

## ADDED Requirements

### Requirement: Autorización de la baja de un Alumno

La baja de un Alumno vía `DELETE /api/alumnos/:id` SHALL exigir una sesión válida y el permiso efectivo `alumno:eliminar`. (HU 20)

#### Scenario: Solicitud sin sesión válida

- **GIVEN** un Alumno activo
- **WHEN** se solicita su baja sin una sesión válida
- **THEN** el sistema responde `401` y no modifica al Alumno ni a su Usuario

#### Scenario: Sesión sin el permiso requerido

- **GIVEN** un Alumno activo y un actor autenticado sin `alumno:eliminar`
- **WHEN** el actor solicita la baja
- **THEN** el sistema responde `403 SIN_PERMISO` y no modifica al Alumno ni a su Usuario

### Requirement: Resultado HTTP de la baja de un Alumno

El comando SHALL responder `204` sin cuerpo en caso de éxito y MUST usar el contrato HTTP de errores vigente para una solicitud inválida, un Alumno inexistente o un Alumno ya dado de baja. El identificador SHALL ser un entero positivo de ruta; la operación no requiere cuerpo. (HU 20)

#### Scenario: Baja confirmada desde el cliente

- **GIVEN** un Alumno activo y un actor con el permiso requerido
- **WHEN** el cliente envía `DELETE /api/alumnos/:id` después de la confirmación
- **THEN** el sistema responde `204` sin cuerpo una vez confirmada la baja

#### Scenario: Identificador inválido

- **GIVEN** un actor con el permiso requerido
- **WHEN** solicita una baja con un identificador que no es un entero positivo válido
- **THEN** el sistema responde `400` y no modifica registros

#### Scenario: El cuerpo no cambia el actor de auditoría

- **GIVEN** un actor con el permiso requerido y un Alumno activo
- **WHEN** el cliente envía campos de auditoría en el cuerpo de la solicitud
- **THEN** el sistema no usa el cuerpo, responde `204` y registra únicamente al actor de la sesión en la baja del Alumno y de su Usuario

#### Scenario: Alumno inexistente

- **GIVEN** un actor con el permiso requerido y un identificador válido sin Alumno asociado
- **WHEN** solicita la baja
- **THEN** el sistema responde `404 ALUMNO_NO_ENCONTRADO` sin modificar registros

#### Scenario: Alumno ya dado de baja

- **GIVEN** un Alumno ya dado de baja con su auditoría registrada
- **WHEN** un actor con el permiso requerido solicita nuevamente la baja
- **THEN** el sistema responde `409 ALUMNO_YA_DADO_DE_BAJA` y no modifica el estado ni la auditoría del Alumno ni de su Usuario

### Requirement: Baja conjunta y auditada de Alumno y Usuario

La baja SHALL dejar inactivos al Alumno y a su Usuario vinculado en una sola operación indivisible. Ambos registros MUST conservar los datos de alta y recibir el mismo actor autenticado y el mismo instante en la auditoría de edición y de baja. La consistencia es una precondición: un Alumno activo SHALL tener su Usuario activo, porque la baja de la cuenta es siempre conjunta. (HU 20; RN-34)

#### Scenario: Baja con auditoría del actor autenticado

- **GIVEN** un Alumno activo y su Usuario activo vinculados, con los datos de alta registrados
- **WHEN** el actor autorizado confirma la baja
- **THEN** el Alumno queda con `activo = false`, ambos quedan dados de baja con el actor y el instante de la operación, y sus datos de alta no cambian

#### Scenario: Fallo durante la baja conjunta

- **GIVEN** un Alumno activo y su Usuario activo vinculados
- **WHEN** falla la persistencia de cualquiera de las dos bajas
- **THEN** la operación no informa éxito y ninguno de los dos registros cambia de estado ni de auditoría

#### Scenario: Dos solicitudes de baja simultáneas

- **GIVEN** un Alumno activo y dos actores autorizados que solicitan su baja al mismo tiempo
- **WHEN** una solicitud completa la baja conjunta
- **THEN** solo esa solicitud tiene éxito; la otra recibe `409 ALUMNO_YA_DADO_DE_BAJA` y no sustituye la auditoría de la primera

### Requirement: Conservación de historial y acceso tras la baja de un Alumno

Una baja exitosa MUST conservar la asignación del profesor, los planes y los entrenamientos del Alumno. A partir de la baja, el Alumno MUST perder acceso, y el profesor que siga asignado SHALL retener su autorización de consulta. (HU 14, HU 20, HU 22; RN-29, RN-34, RN-35)

#### Scenario: El historial y la asignación permanecen

- **GIVEN** un Alumno activo con profesor asignado, planes y entrenamientos, y un Profesor activo con acceso de consulta
- **WHEN** se da de baja al Alumno
- **THEN** se conservan sus planes, entrenamientos y asignación, y el profesor asignado puede seguir consultándolos según las reglas vigentes

#### Scenario: El Alumno dado de baja pierde acceso

- **GIVEN** un Alumno que tenía credenciales válidas y una sesión emitida antes de la baja
- **WHEN** después de la baja intenta iniciar sesión, renovar el acceso o usar la sesión en una ruta protegida
- **THEN** se rechazan los intentos con `401` bajo el contrato vigente y no se emite una sesión ni un acceso nuevos

## MODIFIED Requirements

### Requirement: Exclusión de registros dados de baja

Las lecturas habituales de las entidades del modelo de identidad SHALL excluir los registros dados de baja, y MUST incluirlos solo cuando la lectura los pida explícitamente. Para `Alumno`, las lecturas de perfiles activos MUST seleccionar por `activo = true`, no por su auditoría de baja. Las lecturas de alumnos que incluyen bajas SHALL conservar el alcance solicitado. (HU 20, HU 22; RN-29, RN-35)

#### Scenario: Listado después de una baja

- **WHEN** se consulta el conjunto de alumnos después de dar de baja a uno
- **THEN** el alumno dado de baja no aparece, y aparece si la consulta pide incluir el histórico

#### Scenario: Rol dado de baja en el catálogo habitual

- **WHEN** se consulta el catálogo de roles después de dar de baja a uno
- **THEN** el rol dado de baja no aparece entre los asignables

#### Scenario: Búsqueda de un perfil de Alumno activo

- **GIVEN** un Alumno activo y otro dado de baja
- **WHEN** se busca por identificador un perfil de Alumno activo
- **THEN** la búsqueda devuelve al activo y no devuelve al dado de baja; una lectura que incluye bajas puede devolver cualquiera de los dos según la autorización vigente
