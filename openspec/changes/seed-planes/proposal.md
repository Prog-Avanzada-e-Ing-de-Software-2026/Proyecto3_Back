# Proposal

## Why

Los seeds actuales ya ofrecen alumnos, profesores y ejercicios, pero no dejan planes con los que probar el flujo de entrenamiento.

## What Changes

- Agregar `yarn db:seed planes` en la misma rama `feature/seed-catalogo`.
- Cargar dos planes completos y reproducibles para dos alumnos ficticios distintos, con sus profesores asignados y referencias al catálogo existente.
- Permitir repetir la carga sin duplicar ni sobrescribir, y rechazar dependencias faltantes o períodos solapados.

## Capabilities

### New Capabilities

- `planes-iniciales`: carga interna de planes de demostración; contextualiza HU 1 y RN-01 a RN-11, sin entregar sus endpoints.

### Modified Capabilities

Ninguna.

## Impact

Registro de seeds, carga y datos de Plan, documentación y pruebas de integración. Sin cambios de esquema, API ni dependencias.

## Fuera de alcance

CRUD, entrenamientos, ejecución contra la base real, S3, cambios en otros seeds y publicación. El acceso directo a MikroORM requiere aprobar una excepción solo para este seed, además de la implementación.
