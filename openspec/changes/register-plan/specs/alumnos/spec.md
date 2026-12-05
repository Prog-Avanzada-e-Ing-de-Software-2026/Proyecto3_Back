# Spec Delta

## Purpose

Permitir que un profesor encuentre y seleccione, entre sus alumnos activos asignados, el destinatario de un plan de entrenamiento.

## ADDED Requirements

### Requirement: Listar los alumnos activos asignados al profesor

El sistema SHALL exponer `GET /api/alumnos/asignados`, que devuelve los alumnos cuyo profesor asignado es el profesor autenticado. Por defecto SHALL incluir solo los activos y no dados de baja; con `incluirInactivos=true` SHALL incluir también los inactivos y dados de baja. La respuesta SHALL incluir identificador, nombre y `activo` de cada alumno y MUST NOT incluir alumnos de otro profesor (HU 1, RN-10, RN-26 y RN-35).

#### Scenario: Alumno de otro profesor

- **GIVEN** dos profesores con alumnos asignados
- **WHEN** uno de ellos consulta sus alumnos asignados
- **THEN** la respuesta incluye solo los suyos

#### Scenario: Alumno dado de baja

- **GIVEN** un alumno dado de baja que conserva el profesor asignado
- **WHEN** el profesor consulta sus alumnos asignados sin `incluirInactivos`
- **THEN** el alumno dado de baja no aparece en los resultados

#### Scenario: Incluir alumnos inactivos

- **GIVEN** un alumno inactivo o dado de baja que conserva el profesor asignado
- **WHEN** el profesor consulta sus alumnos asignados con `incluirInactivos=true`
- **THEN** el alumno aparece en los resultados con `activo: false`

#### Scenario: Usuario sin perfil de profesor

- **GIVEN** una sesión con `alumno:consultar` cuyo usuario no tiene perfil de `Profesor`
- **WHEN** solicita el listado de alumnos asignados
- **THEN** la API responde `403`

### Requirement: Buscar alumnos por nombre

El sistema SHALL aceptar `nombre` como filtro opcional por coincidencia parcial, sin distinguir mayúsculas ni diacríticos y recortando los espacios exteriores. Un nombre vacío MUST tratarse como omitido, y una búsqueda sin coincidencias MUST devolver una página vacía (HU 1).

#### Scenario: Coincidencia parcial con acentos

- **GIVEN** alumnos llamados «Sofía Pérez» y «Martín Gómez» asignados al profesor
- **WHEN** busca «SOFIA»
- **THEN** la respuesta incluye únicamente a «Sofía Pérez»

#### Scenario: Búsqueda sin coincidencias

- **WHEN** busca un nombre que no pertenece a ningún alumno asignado
- **THEN** la API responde `200` con `items: []` y `totalPages: 0`

### Requirement: Paginar el listado de alumnos asignados

El sistema SHALL aceptar `page` y `limit` como parámetros opcionales con valores iniciales 1 y 10, y MUST devolver `items`, `page`, `limit` y `totalPages`. El orden MUST ser estable por nombre ascendente y, ante empate, por identificador ascendente (HU 1).

#### Scenario: Navegación entre páginas

- **GIVEN** 12 alumnos activos asignados al profesor
- **WHEN** consulta la primera página y luego la segunda
- **THEN** la primera contiene 10 alumnos y la segunda los 2 restantes, sin repetir resultados, con `totalPages: 2`

#### Scenario: Límite fuera de rango

- **WHEN** solicita el listado con `page=0` o `limit=101`
- **THEN** la API responde `400`

### Requirement: Exigir sesión y permiso de consulta de alumnos

La operación SHALL exigir una sesión vigente y el permiso `alumno:consultar`. Sin sesión MUST responder `401` y sin el permiso MUST responder `403` (HU 1).

#### Scenario: Solicitud sin sesión

- **WHEN** se solicita el listado sin una sesión vigente
- **THEN** la API responde `401`

#### Scenario: Solicitud sin permiso

- **GIVEN** una sesión vigente sin `alumno:consultar`
- **WHEN** solicita el listado
- **THEN** la API responde `403`
