## ADDED Requirements

### Requirement: Datos de la nómina de alumnos

`GET /api/alumnos/nomina` SHALL devolver una fila por Alumno, activo o dado de baja, con `id` del perfil, `nombre`, `numeroDocumento`, `numeroTelefono`, `fechaNacimiento` en formato `YYYY-MM-DD`, `email` del Usuario asociado, `activo` booleano y `profesorAsignado` como `{ id, nombre }` o `null` si no hay asignación. La respuesta MUST NOT exponer credenciales ni otros datos internos (HU 25).

#### Scenario: Nómina sin filtros

- **GIVEN** un Alumno activo sin Profesor y un Alumno dado de baja que conserva su Profesor asignado y cuyo Usuario también está dado de baja
- **WHEN** una sesión autorizada consulta la nómina sin filtros
- **THEN** la API responde `200` con ambos perfiles, sus identificadores y sus datos, incluido el email de la cuenta dada de baja
- **AND** muestra `profesorAsignado: null` para el primero y el identificador y nombre del Profesor para el segundo, sin exponer datos internos

### Requirement: Filtros de la nómina de alumnos

La API SHALL combinar por intersección los filtros opcionales `nombre`, `activo` y `conProfesor`. El nombre se busca por coincidencia parcial sin distinguir mayúsculas ni tildes. Los booleanos admiten solo `true` o `false`: `activo` distingue activos de bajas y `conProfesor` distingue si hay o no Profesor asignado. Un filtro omitido o un nombre vacío tras recortar espacios no restringen la búsqueda (HU 25).

#### Scenario: Búsqueda y filtros combinados

- **GIVEN** alumnos activos y dados de baja cuyos nombres coinciden con «Pérez», con y sin Profesor asignado, y otros alumnos con nombres distintos
- **WHEN** una sesión autorizada consulta `?nombre=perez&activo=false&conProfesor=true`
- **THEN** solo recibe los alumnos dados de baja que coinciden por nombre y tienen Profesor asignado

#### Scenario: Filtro booleano inválido

- **WHEN** una sesión autorizada envía `activo` o `conProfesor` con un valor distinto de `true` o `false`
- **THEN** la API responde `400` con el contrato común de validación

### Requirement: Paginación de la nómina de alumnos

La API SHALL ordenar por `nombre` e `id` ascendentes y paginar el resultado filtrado con `page` y `limit` enteros (por defecto 1 y 10; mínimos 1 y máximo de `limit` 100). El sobre SHALL tener solo `items`, `page`, `limit` y `totalPages` (HU 25).

#### Scenario: Páginas de tamaño configurable y orden estable

- **GIVEN** doce alumnos que coinciden con los filtros, algunos con el mismo nombre, y otros que no coinciden
- **WHEN** una sesión autorizada solicita la nómina sin parámetros de página y luego pide `page=2&limit=5` con los mismos filtros
- **THEN** la primera respuesta contiene diez filas y dos páginas; la segunda contiene las filas 6 a 10 y tres páginas, contando solo los perfiles filtrados y desempatando los nombres iguales por identificador ascendente

#### Scenario: Nómina sin coincidencias

- **WHEN** una sesión autorizada aplica filtros sin coincidencias
- **THEN** la API responde `200` con `items: []`, los valores efectivos de `page` y `limit`, y `totalPages: 0`

#### Scenario: Paginación inválida

- **WHEN** una sesión autorizada envía una página o un tamaño inválidos
- **THEN** la API responde `400` con el contrato común de validación

### Requirement: Autorización de la nómina de alumnos

La API SHALL exigir una sesión válida y el permiso efectivo `alumno:consultar-nomina`. El nombre del rol y el permiso `alumno:consultar` MUST NOT sustituirlo, y poseer `alumno:consultar` MUST NOT ser un requisito adicional. La autorización de `GET /api/alumnos/asignados` permanece sin cambios (HU 25, HU 22 y RN-34).

#### Scenario: Sesión ausente o inválida

- **WHEN** se solicita la nómina sin sesión válida, incluso si un token corresponde a una cuenta dada de baja
- **THEN** la API responde `401`

#### Scenario: Sesión válida sin permiso de nómina

- **GIVEN** una sesión válida sin `alumno:consultar-nomina`, aunque el usuario tenga el rol Administrador o posea `alumno:consultar`
- **WHEN** solicita la nómina
- **THEN** la API responde `403`

#### Scenario: Permiso concedido a un rol distinto de Administrador

- **GIVEN** una sesión válida con `alumno:consultar-nomina` concedido a un rol distinto de Administrador y sin `alumno:consultar`
- **WHEN** consulta la nómina con parámetros válidos
- **THEN** la API responde `200`

### Requirement: Carga inicial del permiso de nómina de alumnos

El catálogo inicial SHALL incluir `alumno:consultar-nomina` con la descripción «Consultar la nómina general de alumnos.». La carga inicial SHALL asignar el permiso por defecto únicamente a Administrador, sin quitar permisos ni asignaciones existentes. Repetirla MUST NOT duplicar la clave ni la asignación (HU 25).

#### Scenario: Primera carga o ampliación del catálogo existente

- **GIVEN** un catálogo vacío o uno existente sin el permiso de nómina
- **WHEN** se ejecuta la carga inicial de identidad
- **THEN** existe el permiso y la asignación inicial se agrega únicamente a Administrador, manteniendo los demás permisos y sus asignaciones

#### Scenario: Reejecución tras una concesión explícita

- **GIVEN** el permiso ya cargado y concedido explícitamente a otro rol
- **WHEN** se ejecuta nuevamente la carga inicial
- **THEN** no se duplica el permiso ni la asignación a Administrador, y la concesión existente se conserva
