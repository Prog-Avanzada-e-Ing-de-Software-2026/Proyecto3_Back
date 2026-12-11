# Design

## Context

El alta de Alumno persiste el perfil y su Usuario en una transacción y reutiliza la validación de documento. PostgreSQL ya impone unicidad de documento por tipo de perfil y de email en `Usuario`. La baja y la reactivación leen el perfil fuera del mapa de identidad de la petición y confirman el estado esperado bajo bloqueo. La nómina de alumnos proyecta datos personales, email, estado y Profesor asignado.

La HU 19 (modificar Profesor) ya resolvió el mismo problema para otro agregado: `PUT` con los campos obligatorios, fecha de ingreso opcional, email preparado en `auth`, comprobación de documento que excluye al propio perfil y escritura transaccional que bloquea perfil y cuenta.

## Decisions

- Exponer `PUT /api/alumnos/{id}` con el permiso `alumno:editar`. La validación HTTP reutiliza la del alta mediante `OmitType` para excluir `profesorId`; el DTO no admite `profesorAsignado`, `activo`, `password` ni datos de auditoría.
- Extraer las validaciones personales del alta a `Alumno.modificarDatos()` y reutilizarlo desde `Alumno.crear()`. El método valida antes de asignar, modifica solo los datos editables y trata `observaciones` con tres estados: omitida conserva, `null` elimina, cadena persiste. No invoca `asignarProfesor()`, no cambia `activo` ni el Usuario.
- Dividir el contrato de entrada en `DatosAlumnoInput` (edición) y `CrearAlumnoInput` (alta, con Usuario y Profesor opcional), siguiendo el sufijo `Input` de Profesor.
- Extender `exigirDocumentoAlumnoDisponible()` y `existsByNumeroDocumentoIncluyendoBaja()` con un identificador a excluir. El alta sigue llamándolos sin ese argumento. La consulta incluye alumnos dados de baja y no consulta profesores, porque la unicidad de documento es por tipo de perfil.
- Incorporar `findByIdIncluyendoBajaAislado()` como lectura aislada (`filters: false`, `disableIdentityMap: true`, `FlushMode.COMMIT`) para que la edición no contamine la unidad de trabajo de la petición ni provoque autoflush. La lectura se comparte con la baja, que tiene las mismas necesidades, y no se altera `findByIdIncluyendoBaja()` porque tiene otros consumidores.
- Agregar `updateWithUsuario()` a `IAlumnoRepository` y a `MikroOrmAlumnoRepository`. Una sola operación transaccional bloquea Alumno y luego Usuario con `PESSIMISTIC_WRITE`, incluye bajas lógicas y escribe únicamente los datos personales, la auditoría de modificación y, si cambió, el email de la cuenta. La fecha de ingreso y las observaciones se escriben solo cuando la solicitud las envió. Si el Alumno desaparece, devuelve `false`; si falta la cuenta, corta la transacción con el error semántico existente.
- Reutilizar la traducción de conflictos únicos del alta mediante un helper privado compartido: `alumno_numero_documento_unique` se traduce a `AlumnoDocumentoDuplicadoError` y `usuario_email_unique` a `USUARIO_DUPLICADO`.
- Ampliar la proyección de la nómina con `fechaIngreso` (ISO-8601 con zona) y `observaciones` (preservando `null`), sin cambiar filtros, orden, paginación ni permiso de consulta.
- Asignar `alumno:editar` a Administrador en la carga inicial. El permiso ya existe; no se crea uno nuevo ni se amplían otros roles.

### Alternativas descartadas

- Reutilizar `findByIdIncluyendoBaja()` para la edición: carga el perfil en el mapa de identidad de la petición y puede provocar autoflush antes de la escritura transaccional. Se prefiere una lectura aislada con nombre explícito.
- Persistir el email en un caso de uso separado: rompe la atomicidad entre perfil y cuenta y permite estados parciales.
- Crear una entidad o tabla nueva para los datos editables: el esquema actual ya los contiene.
- Crear un endpoint de detalle para la edición: la nómina existente puede transportar los dos campos faltantes sin duplicar la consulta.
- Extender `CreateAlumnoDto` sin excluir `profesorId`: la edición podría intentar cambiar el Profesor, que está fuera del alcance de la HU.

## Risks / Trade-offs

- Una comprobación previa de disponibilidad puede quedar desactualizada por concurrencia. Las restricciones únicas de PostgreSQL y la transacción son la protección final: un conflicto revierte la edición completa.
- Toda la escritura usa el contexto transaccional del fork, por lo que un cambio concurrente sobre el estado o la asignación de Profesor no se sobrescribe con una copia leída fuera de la transacción.
- La ampliación de la nómina cambia el contrato observable de un endpoint existente; las pruebas de nómina que comparan la forma exacta de la fila requerirán incorporar los dos campos nuevos.

## Migration Plan

El cambio usa el esquema, las restricciones y los permisos existentes. No hay migración. Revertir el código retira la ruta de edición y los campos nuevos de la nómina, y conserva las ediciones ya realizadas.

## Verification

La verificación automatizada cubre las invariantes de `Alumno.modificarDatos`, la orquestación de `UpdateAlumnoUseCase`, el contrato HTTP completo, la persistencia transaccional con PostgreSQL real y la unicidad concurrente. Se ejecutaron las suites de dominio, aplicación, integración, nómina y carga inicial afectadas.
