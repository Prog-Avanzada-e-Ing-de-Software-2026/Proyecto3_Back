# Design

## Context

`Entrenamiento` declara dos propiedades enteras obligatorias y una relación `ManyToOne` obligatoria a `Plan`, con `deleteRule: restrict`. `Migration20261122180000` creó las columnas `nro_semana` y `nro_dia_plan` como `NOT NULL`. No se modifica esa migración histórica.

## Goals / Non-Goals

Eliminar ambos números del modelo y del esquema, preservando el resto del agregado. No introducir otro modo de identificar el día ni cambiar la selección descrita por RN-16 y HU 8. Ver el alcance en `proposal.md`.

## Decisions

1. Retirar las dos propiedades y ajustar el comentario de `Entrenamiento`. Mantener sin cambios la relación `plan`, su índice y la colección inversa. Dejar las columnas en la base se descarta porque sus restricciones `NOT NULL` impedirían guardar nuevas filas sin ambos valores.
2. Agregar una migración posterior a las existentes que elimine únicamente ambas columnas. No usar `schema:update` ni editar migraciones aplicadas. Los demás agregados y sus números de semana no se modifican.
3. No inventar semana o día durante el rollback. En una tabla vacía, `down()` puede recrear las dos columnas enteras `NOT NULL`; si existen filas, debe rechazar antes de modificar el esquema con un error explícito. Para recuperar una base poblada se necesita el respaldo previo: los valores eliminados no son reconstruibles desde la relación al plan. Se descartan valores ficticios por defecto y columnas permanentemente nullables porque no restauran el contrato anterior.

## Risks / Trade-offs

- Pérdida irreversible de los valores eliminados → respaldo antes de desplegar; ninguna ejecución sobre bases compartidas sin autorización.
- Incompatibilidad con la versión anterior de la aplicación → coordinar migración y despliegue sin escritores de la versión anterior.
- Discrepancia documental → el análisis todavía enumera «Día del plan»; se informa sin asumir autorización para cambiar RN-16, HU 8 ni la documentación de dominio.

## Migration Plan

Verificar el estado de migraciones, detener escritores incompatibles, tomar respaldo y aplicar la nueva migración con autorización. Confirmar que solo desaparezcan las dos columnas y que permanezcan filas, relaciones, índices y auditoría. El rollback sobre una tabla vacía usa `down()`; sobre una poblada requiere restaurar el respaldo en una operación autorizada, no ejecutar un `down()` que fabrique datos.

## Testing Strategy

Usar Vitest y el arnés PostgreSQL 18/Testcontainers existente. Observar RED antes de retirar propiedades y crear la migración. Probar escritura/lectura sin ambos números, conservación de datos de una fila anterior, ausencia de ambas columnas, clave foránea y obligatoriedad del plan. Verificar también el rollback vacío y el rechazo sin mutaciones cuando hay filas. No sustituir la base real por mocks ni declarar pruebas aprobadas si Docker no está disponible.

Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `yarn check:docs`, además de la validación OpenSpec estricta. Riesgo: datos persistidos (ítem 1); la implementación requiere verificación independiente.
