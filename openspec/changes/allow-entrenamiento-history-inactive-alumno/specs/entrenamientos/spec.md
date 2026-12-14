# Spec Delta

## MODIFIED Requirements

### Requirement: Autorizar las consultas de entrenamientos

El sistema SHALL exigir sesión válida y el permiso `entrenamiento:consultar`. Historial y detalle SHALL aceptar al Alumno activo titular o al Profesor activo asignado, incluso si el titular está dado de baja. Última carga SHALL aceptar al Alumno activo de la sesión. Una sesión inválida SHALL recibir `401` y el acceso denegado SHALL recibir `403` (HU 9, HU 10, RN-28, RN-29, RN-34 y RN-35).

#### Scenario: Intentar acceder al historial de otro alumno

- **Given** un alumno activo autenticado con el permiso de consulta
- **When** solicita el listado para el identificador de otro alumno o el detalle de un entrenamiento ajeno existente
- **Then** la API responde `403` e informa que el alumno solo puede consultar sus propios entrenamientos

#### Scenario: Sesión válida sin acceso

- **Given** una sesión válida sin el permiso o sin un perfil habilitado para la operación
- **When** se solicita cualquiera de las tres consultas
- **Then** la API responde `403` con un mensaje que explica la condición que impide el acceso

#### Scenario: Sesión ausente o inválida

- **Given** que la petición carece de una sesión válida
- **When** solicita cualquiera de las tres consultas
- **Then** la API responde `401`

#### Scenario: Alumno sin profesor asignado

- **Given** un alumno activo con el permiso y sin profesor asignado
- **When** solicita su historial, el detalle de un entrenamiento propio o la última carga propia
- **Then** obtiene los resultados que correspondan a la consulta

#### Scenario: Historial de un alumno dado de baja

- **Given** un Alumno dado de baja con entrenamientos conservados y un Profesor activo que sigue asignado al Alumno y tiene permiso de consulta
- **When** el Profesor solicita el historial o el detalle de uno de esos entrenamientos
- **Then** la API responde `200` con los entrenamientos conservados

#### Scenario: Profesor consulta un alumno asignado

- **Given** un Profesor activo con permiso y un Alumno activo asignado
- **When** consulta el historial o un entrenamiento de ese Alumno
- **Then** puede recuperar sus entrenamientos

#### Scenario: Profesor consulta un alumno que no tiene asignado

- **Given** un Profesor activo con permiso y un Alumno con entrenamientos registrados que no tiene asignado
- **When** solicita el historial o el detalle de un entrenamiento del Alumno
- **Then** la API responde `403`, incluso si el titular está dado de baja

#### Scenario: El alumno intenta consultar mientras está dado de baja

- **Given** un Alumno dado de baja con entrenamientos registrados
- **When** intenta consultar su historial propio o el detalle de un entrenamiento propio
- **Then** la API deniega el acceso con `401` si su sesión ya no es válida o con `403` si la sesión es válida pero no tiene perfil activo
