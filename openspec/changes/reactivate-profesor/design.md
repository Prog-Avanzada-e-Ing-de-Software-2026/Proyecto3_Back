# Design

## Context

`Profesor.reactivar()` ya comprueba la transición del perfil y cambia `activo`. `Usuario` deriva su estado activo de `deletedAt`. En esta rama existe el caso de uso de baja de Usuario. La edición de Profesor ya usa el repositorio de Profesor para persistir juntos el perfil y su cuenta.

## Decisions

- Exponer un comando separado, sin cuerpo, con el identificador que recibe el frontend desde la nómina de la HU 30. Documentar la confirmación en OpenAPI y autorizar el comando con el decorador de `profesor:reactivar`. La HU 31 incorpora el permiso que el catálogo previo había dejado fuera por falta de una historia que lo necesitara.
- Reutilizar `Profesor.reactivar()` para validar la transición. El flujo de aplicación prepara el estado y la auditoría de las dos entidades. Ante una baja lógica, los campos `deletedAt` y `deletedById` se limpian juntos. `Usuario` conserva el mismo identificador, email, rol y credenciales. La cuenta que ya esté activa conserva su auditoría si el comando solo cambia el perfil.
- Agregar una operación de reactivación al puerto existente de Profesor y una lectura explícita que incluya bajas. Resolver el Usuario a través de `auth`. El caso de uso prepara los cambios y hace una sola llamada de escritura. El adaptador usa una transacción, bloquea las filas vigentes en el orden Profesor–Usuario y verifica que el perfil siga dado de baja antes de escribir. Así, dos confirmaciones concurrentes no sobrescriben la auditoría de la primera.
- Reutilizar las entidades, la unidad de trabajo de MikroORM y la carga inicial idempotente. Guardar cada agregado por separado permitiría un cambio parcial. La acción de reactivación se limita a Profesor y Usuario, pues la baja ya determina qué asignaciones quedan vigentes según RN-27.

## Risks / Trade-offs

- Los filtros habituales ocultan las bajas. Las lecturas de reactivación incluyen esos registros explícitamente y conservan los filtros vigentes del resto de las operaciones.
- Si se produce un error al guardar cualquiera de las filas, la transacción conserva el estado previo de ambas. Las solicitudes concurrentes esperan el bloqueo del perfil y verifican su estado vigente.

## Migration Plan

El cambio usa el esquema existente. La carga de catálogo agrega el permiso y lo asigna a Administrador de forma aditiva. Revertir el código retira el comando y conserva las reactivaciones efectuadas.

## Verification

Verificar luego la transición de dominio, el contrato HTTP, el acceso con la cuenta existente, la auditoría y la reversión con PostgreSQL. Mantener diferidas la escritura y ejecución de pruebas según la indicación previa.
