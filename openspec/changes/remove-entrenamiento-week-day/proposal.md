# Proposal

## Why

El usuario pidió «quitar los atributos primitivos nroSemana y nroDiaPlan para dejar solo la relación a plan como está definida actualmente» y confirmó «Inclui la migración». El modelo persistido debe acompañar esa simplificación sin modificar la asociación al plan.

## What Changes

- **BREAKING**: retirar `nroSemana` y `nroDiaPlan` de `Entrenamiento` y eliminar `nro_semana` y `nro_dia_plan` mediante una migración nueva.
- Conservar la relación obligatoria a `Plan`, su clave foránea, su índice y el resto de los datos del entrenamiento.
- Actualizar el comentario de la entidad y cubrir el cambio con pruebas contra PostgreSQL real.

## Capabilities

### New Capabilities

- `entrenamientos`: persistencia de entrenamientos asociados al plan sin conservar números de semana ni día.

### Modified Capabilities

Ninguna capacidad principal existente cubre este comportamiento.

## Impact

Entidad de entrenamientos, nueva migración y pruebas de persistencia. No requiere dependencias ni endpoints nuevos. La eliminación de columnas pierde sus valores anteriores; aplicar sobre una base compartida requiere respaldo y autorización explícita.

Trazabilidad: RN-16 y HU 8 describen la asociación al plan y la selección de día y semana. Este cambio solo elimina su almacenamiento en el entrenamiento: no elimina la selección como guía. El análisis de dominio todavía enumera «Día del plan» como atributo; se registra la discrepancia, sin reescribir documentación de negocio fuera del alcance solicitado.

## Fuera de alcance

Cambiar RN-16 o HU 8, agregar relaciones sustitutas, modificar `Plan`, `DiaDelPlan` o `PrescripcionSemanal`, editar migraciones anteriores, implementar el registro HTTP, aplicar migraciones sobre bases compartidas, push o archivar el cambio. Los commits locales fueron autorizados posteriormente por el usuario (ver `tasks.md`).
