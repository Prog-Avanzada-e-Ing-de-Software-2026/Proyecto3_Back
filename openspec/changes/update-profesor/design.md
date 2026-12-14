# Design

## Context

El alta persiste `Profesor` y `Usuario` en una transacción. PostgreSQL ya impone unicidad de documento por tipo de perfil y de email en `Usuario`. El servicio `exigirDocumentoProfesorDisponible` permite excluir el identificador del Profesor editado.

## Decisions

- Exponer `PUT /api/profesores/{id}` para recibir en una sola solicitud todos los campos obligatorios y conservar la fecha de ingreso cuando se omita. La validación HTTP reutiliza la del alta. El guard aplica `@RequierePermiso(PROFESOR_EDITAR)` y el caso de uso toma al actor autenticado para auditoría.
- Incorporar `updateWithUsuario` a `IProfesorRepository` y a `MikroOrmProfesorRepository`. El comando y la operación de alta comparten el mismo puerto y la misma validación de documento. La lectura de edición y la escritura bajo bloqueo incluyen perfiles y cuentas dados de baja y conservan su estado y auditoría de baja.
- Nombrar los contratos de entrada de las entidades con el sufijo `Input`. Actualizar sus consumidores al renombrar los tipos sin alterar las reglas de construcción.
- Preparar los datos personales en `Profesor` y el email en `auth`, con la identidad actual excluida de la validación de unicidad. Una sola operación de `IProfesorRepository` bloquea los registros vigentes y persiste el Profesor y su Usuario en la misma transacción. Si se omitió la fecha de ingreso, se conserva el valor vigente que se leyó bajo bloqueo.
- Reutilizar la comprobación de documento con el identificador actual y traducir los conflictos de unicidad de PostgreSQL al contrato HTTP existente. Registrar la auditoría con el actor autenticado. El modelo conserva la relación existente entre `Profesor` y `Usuario`, donde vive el email de acceso.

## Risks / Trade-offs

- Una verificación previa de disponibilidad puede quedar desactualizada por concurrencia. Las restricciones de unicidad y la transacción garantizan que un conflicto revierta la edición completa.

## Migration Plan

El cambio usa el esquema y los permisos existentes. Revertir el código retira la ruta de edición y conserva las ediciones ya realizadas.

## Verification

La verificación posterior cubre invariantes en dominio y contratos HTTP, persistencia atómica y unicidad concurrente con PostgreSQL. La escritura y ejecución de pruebas queda diferida por indicación del usuario.
