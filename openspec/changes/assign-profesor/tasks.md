# Tasks

## 1. Dominio

- [x] 1.1 Verificar por lectura que `Alumno.asignarProfesor()` y `Profesor.asegurarPuedeRecibirAlumnos()` cubren RN-26 y conservan la relación inversa sin escrituras manuales; no modificar la entidad si el comportamiento ya satisface la HU 23 (Asignación del Profesor de un Alumno).

## 2. Persistencia

- [x] 2.1 Agregar `getEstadoAlumnoParaAsignacion()` y su tipo junto a los helpers de aplicación, con identificador, actividad y Profesor asignado anterior del Alumno (Asignación atómica y conflictos concurrentes).
- [x] 2.2 Extender `IAlumnoRepository` con `findByIdIncluyendoBajaAisladoConProfesor()` y `assignProfesor(alumno, esperado)` (Asignación atómica y conflictos concurrentes).
- [x] 2.3 Implementar `findByIdIncluyendoBajaAisladoConProfesor()` como lectura aislada con bajas incluidas, sin mapa de identidad y con `FlushMode.COMMIT` (Asignación atómica y conflictos concurrentes).
- [x] 2.4 Implementar `assignProfesor()` con el patrón transaccional vigente, bloqueo Profesor de destino → Alumno, revalidación de actividad y asignación, reatachado de la referencia administrada y escritura condicional de la auditoría de edición (Asignación atómica y conflictos concurrentes; Auditoría de la asignación). Verificación posterior de las carreras con la baja de Alumno, la baja de Profesor y dos reasignaciones simultáneas.

## 3. Aplicación

- [x] 3.1 Crear `ProfesorAsignadoResult` con el identificador del Alumno y el mensaje de éxito (Asignación del Profesor de un Alumno).
- [x] 3.2 Crear `AssignProfesorUseCase` con `exigirActor`, lectura aislada del Alumno, obtención del Profesor por `FindProfesorByIdIncluyendoBajaUseCase`, captura de la instantánea anterior, `alumno.asignarProfesor()`, auditoría de edición solo si la asignación cambia, llamada al puerto y traducción del conflicto a `ConflictoEstadoError` (Asignación del Profesor de un Alumno; Asignación atómica y conflictos concurrentes; Auditoría de la asignación).

## 4. Presentación

- [x] 4.1 Crear `AssignProfesorDto` con `profesorId` obligatorio, entero positivo y no nulo, con mensajes de validación en español y `@ApiProperty` (Asignación del Profesor de un Alumno; Errores y autorización de la asignación).
- [x] 4.2 Exponer y documentar `PUT /api/alumnos/{id}/profesor` con `alumno:asignar`, reutilizando `AlumnoIdParamsDto`, y registrar el caso de uso en `AlumnosModule` sin nuevos ciclos entre módulos (Asignación del Profesor de un Alumno; Errores y autorización de la asignación).

## 5. Autorización y datos existentes

- [x] 5.1 Conceder `alumno:asignar` a Administrador en la carga inicial, sin crear permisos ni ampliar los roles Profesor o Alumno (Selección de Profesores activos).
- [x] 5.2 Revisar por lectura que la nómina identifica al Profesor actual y que las consultas de planes y entrenamientos dependen de la asignación vigente, sin modificar código fuera del alcance (Conservación de planes, entrenamientos y autoría histórica).

## 6. Verificación

- [x] 6.1 Ejecutar `yarn typecheck`, `yarn lint` y `openspec validate assign-profesor --strict` sobre los archivos afectados (todas las capacidades).

## 7. Pruebas

- [x] 7.1 Cubrir en pruebas de dominio que `Alumno.asignarProfesor()` rechaza un Alumno inactivo y un Profesor inactivo, incluso al repetir el mismo Profesor (Asignación del Profesor de un Alumno).
- [x] 7.2 Cubrir la orquestación de `AssignProfesorUseCase` con dobles de los puertos: actor requerido, Alumno y Profesor inexistentes, misma asignación sin auditoría, asignación distinta con auditoría y conflicto de estado (Asignación del Profesor de un Alumno; Auditoría de la asignación).
- [x] 7.3 Cubrir el contrato HTTP con `test/integration`: `200`, `400`, `401`, `403`, `404` y `409`, incluida la concesión del permiso al Administrador y la búsqueda de Profesores activos (Errores y autorización de la asignación; Selección de Profesores activos).
- [x] 7.4 Cubrir la persistencia real con PostgreSQL: bloqueo y carrera con la baja de Alumno, la baja de Profesor y dos reasignaciones simultáneas; conservación de planes, entrenamientos y autoría histórica (Asignación atómica y conflictos concurrentes; Conservación de planes, entrenamientos y autoría histórica).
- [x] 7.5 Actualizar `test/integration/seeder.spec.ts`, que hoy espera 19 asignaciones rol–permiso, por la nueva concesión a Administrador (Selección de Profesores activos).
