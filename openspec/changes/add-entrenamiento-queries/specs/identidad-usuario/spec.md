# Spec Delta

## ADDED Requirements

### Requirement: Consultar el perfil propio de Alumno

El sistema SHALL exponer `GET /api/alumnos/me` para consultar el perfil activo del alumno autenticado. El sistema MUST resolver el perfil a partir del usuario de la sesión y devolver únicamente `id`, `nombre`, `fechaNacimiento`, `numeroDocumento`, `numeroTelefono`, `fechaIngreso`, `observaciones` y `profesorAsignado`. Este último contiene solo `id` y `nombre` o es `null` (HU 9, RN-28 y RN-34).

#### Scenario: Obtener los datos del perfil y del profesor asignado

- **Given** una sesión válida vinculada a un alumno activo con profesor asignado
- **When** el usuario solicita su perfil
- **Then** recibe los campos del perfil de Alumno y el identificador y nombre del profesor asignado

#### Scenario: Obtener un perfil sin profesor asignado

- **Given** un alumno activo autenticado y sin profesor asignado
- **When** solicita su perfil
- **Then** lo recibe con `profesorAsignado: null`

#### Scenario: Rechazar una consulta de perfil sin acceso

- **Given** una petición sin sesión válida o una sesión válida sin perfil de Alumno activo
- **When** solicita el perfil propio
- **Then** la API responde `401` para la sesión ausente o inválida y `403` para la sesión sin perfil activo
