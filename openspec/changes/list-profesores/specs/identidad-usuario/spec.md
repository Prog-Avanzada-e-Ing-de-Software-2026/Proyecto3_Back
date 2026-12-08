## ADDED Requirements

### Requirement: Nómina de profesores por estado

`GET /api/profesores` SHALL requerir `profesor:consultar` y devolver profesores activos y dados de baja. Cada fila SHALL incluir identificador, nombre, número de documento, número de teléfono, fecha de nacimiento, email de su Usuario asociado, cantidad total de alumnos aún asignados, incluidos los dados de baja, y estado (HU 21, HU 30, RN-26, RN-27 y RN-32).

#### Scenario: Nómina sin filtros

- **GIVEN** un Profesor activo con dos alumnos activos y un alumno dado de baja todavía asignados y un Profesor dado de baja cuyo Usuario también está dado de baja
- **WHEN** un Usuario autorizado solicita la nómina
- **THEN** recibe ambas filas con su estado, sus datos de identificación y el email de cada Usuario asociado
- **AND** la cantidad total de alumnos asignados es tres para el primero y cero para el segundo

#### Scenario: Consulta sin autorización

- **WHEN** se solicita la nómina sin sesión válida o sin el permiso `profesor:consultar`
- **THEN** la API responde `401` o `403`, respectivamente

### Requirement: Búsqueda y paginación de la nómina de profesores

La API SHALL aceptar `nombre` y `estado` como filtros opcionales y combinables. El nombre se busca por coincidencia parcial, sin distinguir mayúsculas ni tildes. El estado admite `activo` o `baja`. La API SHALL usar `page` y `limit` con valores por defecto de 1 y 10, un máximo de 100 por página y el sobre de paginación común (HU 30).

#### Scenario: Búsqueda combinada por nombre y estado

- **GIVEN** profesores activos y dados de baja con `Pérez` en el nombre
- **WHEN** se consulta `nombre=perez&estado=baja`
- **THEN** solo se incluyen los profesores dados de baja cuyo nombre coincide

#### Scenario: Tamaño de página configurable

- **GIVEN** más de diez profesores coincidentes
- **WHEN** se pide la nómina con valores por defecto o con `limit=5`
- **THEN** se devuelven hasta diez o hasta cinco filas, respectivamente, en orden estable por nombre e identificador y con el total de páginas filtrado

#### Scenario: Búsqueda sin resultados

- **WHEN** ningún Profesor coincide con los filtros
- **THEN** la API responde `200`, con `items` vacío y `totalPages` igual a cero

#### Scenario: Estado inválido

- **WHEN** se envía un estado diferente de `activo` o `baja`
- **THEN** la API responde `400`
