# Design

## Context

`Alumno.profesorAsignado` es una relación `ManyToOne` opcional ya mapeada a `profesor_asignado_id`, con clave foránea e índice. `Alumno.asignarProfesor()` valida que el Alumno esté activo, delega en `Profesor.asegurarPuedeRecibirAlumnos()` y cambia la relación; es el comportamiento que usan el alta de Alumno y la reactivación. `Profesor.alumnos` es la colección inversa de solo lectura.

La baja de Profesor y la reactivación de Alumno ya resuelven un problema equivalente: leen fuera del mapa de identidad de la petición, capturan una instantánea del estado relevante y confirman la escritura en una transacción que revalida ese estado bajo bloqueo. La baja de Profesor bloquea primero la fila del Profesor y después los Alumnos asignados.

## Decisions

- Exponer `PUT /api/alumnos/{id}/profesor` con el permiso `alumno:asignar` y el cuerpo `{ profesorId }`. `PUT` expresa que se establece el valor de la relación y permite que repetir la misma asignación sea idempotente.
- Reutilizar `alumno.asignarProfesor(profesor)` dentro de `AssignProfesorUseCase`; no se crea un servicio de dominio, un método paralelo ni se asigna la relación directamente desde la aplicación. El Profesor de destino se obtiene con `FindProfesorByIdIncluyendoBajaUseCase`, el contrato exportado por `ProfesoresModule`; el caso de uso no inyecta el repositorio de Profesores.
- Agregar una instantánea en `application/helpers/estado-alumno-para-asignacion.helper.ts` con el identificador, la actividad y el Profesor asignado anterior del Alumno. El tipo se declara junto al helper, como ya ocurre con los estados de alta, baja y reactivación, y el puerto lo consume como tipo de su firma.
- Incorporar `findByIdIncluyendoBajaAisladoConProfesor()` como lectura aislada (`filters: false`, `disableIdentityMap: true`, `FlushMode.COMMIT`) que carga solo el Profesor asignado. La misma variante sirve a la reactivación, que también necesita el estado del Profesor; no se reutiliza `findByIdIncluyendoBaja()` porque devuelve una instancia del mapa de identidad de la petición.
- Agregar `assignProfesor(alumno, esperado)` a `IAlumnoRepository` y a `MikroOrmAlumnoRepository`. El contrato recibe la entidad ya modificada por el dominio y la instantánea anterior, nunca un par de identificadores.
- La escritura transaccional bloquea primero el Profesor de destino con `PESSIMISTIC_WRITE`, releyéndolo con bajas incluidas y comparando su actividad con la instantánea; después bloquea y relee al Alumno con bajas incluidas y compara actividad y Profesor asignado. Ese orden es el mismo que usa la baja de Profesor y evita un ciclo de bloqueos. No se bloquea al Profesor anterior: escribir la clave foránea no requiere su fila y bloquearlo agregaría una arista de espera innecesaria.
- Si alguna comparación falla, el adaptador devuelve conflicto sin escribir. Si la asignación preparada coincide con el Profesor bloqueado y con la asignación vigente, devuelve éxito sin reescribir la auditoría; si difiere, reatacha la referencia administrada y copia únicamente la relación y la auditoría de edición del Alumno.
- El caso de uso no reintenta. Reintentar a ciegas una reasignación podría sobrescribir la decisión de otro administrador; la reactivación sí reintenta porque su operación es idempotente respecto de un único estado objetivo.
- Otorgar `alumno:asignar` a Administrador en `ROLES_INICIALES`. El permiso ya existe en `NOMBRES_PERMISO` y en `PERMISOS_INICIALES`; no se crea ninguno ni se amplían los roles Profesor o Alumno.

### Alternativas descartadas

- Crear un servicio de dominio para asignar: `Alumno.asignarProfesor()` ya expresa la invariante y un servicio solo coordinaría, que es responsabilidad del caso de uso.
- Usar `nativeUpdate()` o `updateMany` para escribir la clave foránea: saltea el dominio y deja la auditoría desactualizada.
- Reutilizar `findByIdIncluyendoBaja()`: contamina la unidad de trabajo de la petición y puede provocar un flush antes de la transacción.
- Crear una lectura aislada por operación: duplica el contrato y la implementación; la variante con Profesor cubre las necesidades de ambas operaciones.
- Bloquear también al Profesor anterior: no aporta consistencia sobre la escritura y multiplica las aristas de espera.
- Crear una tabla de historial de asignaciones, un evento persistido o un `EventBus`: el efecto documentado se obtiene de la relación vigente y el alcance no incluye historial.
- Recargar el Alumno y reintentar la escritura cuando el estado cambió: sobrescribiría una decisión administrativa concurrente.
- Documentar el nuevo permiso: `alumno:asignar` ya existe; solo falta su concesión al Administrador.

## Risks / Trade-offs

- La instantánea del caso de uso puede quedar desactualizada entre la lectura y la escritura; las comparaciones bajo bloqueo y el `409` son la protección, y la operación nunca deja escrituras parciales.
- Un cambio de asignación concurrente con otro se resuelve con un único ganador; el segundo administrador recibe un conflicto y debe revisar el estado antes de volver a intentar.
- Si se bloquea al Profesor de destino y ese Profesor se está dando de baja, la asignación espera y luego responde `409`, o la baja espera y luego desasigna; el orden común de bloqueos impide un ciclo.
- La concesión del permiso al Administrador cambia la carga inicial de roles. Las pruebas existentes que comparan el total de asignaciones rol–permiso quedan desactualizadas y deberán actualizarse en la etapa de pruebas, que este cambio no ejecuta.

## Migration Plan

No hay migración: el esquema, la clave foránea, el índice y el permiso ya existen. Revertir el código retira la ruta de asignación y la concesión del permiso, y conserva las asignaciones ya persistidas.

## Verification

La verificación automatizada cubre las invariantes de `Alumno.asignarProfesor` (ALUM-ASIG-01 y 02), la orquestación de `AssignProfesorUseCase` (ALUM-ASIG-03, 04, 05, 11 y 12), el contrato HTTP completo y la persistencia real con PostgreSQL para la conservación del historial (ALUM-ASIG-06), la transferencia de acceso (ALUM-ASIG-07), la búsqueda paginada (ALUM-ASIG-08), la nómina (ALUM-ASIG-09) y las carreras con bajas y reasignaciones simultáneas (ALUM-ASIG-12). Las partes de interfaz de ALUM-ASIG-09 y 10 quedan como verificación manual del cliente.

`yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate assign-profesor --strict` se ejecutaron en verde.
