# Proposal

## Why

El modelo documentado contiene movilidad y core en Plan, y los ejercicios de fuerza en DiaDelPlan. Se quiere representar esa estructura sin que EjercicioPlanificado conozca a sus contenedores ni persista un bloque redundante.

## What Changes

- Separar las colecciones movilidad y core de Plan, conservando diasPlan.
- Conservar DiaDelPlan.ejercicios, con navegación unidireccional.
- Eliminar plan, diaDelPlan y bloque de EjercicioPlanificado; conservar ejercicio, orden, identificador técnico y auditoría.
- Persistir las tres colecciones mediante asociaciones intermedias, sin permitir compartir una misma inclusión entre contenedores.
- Migrar las pertenencias existentes sin perder ejercicios, orden ni auditoría.
- Eliminar el catálogo de bloques si queda sin consumidores.

## Capabilities

### New Capabilities

- `composicion-plan`: conservación de movilidad y core comunes al plan y fuerza particular de cada día (RN-01, RN-02; HU 1 y HU 3).

### Modified Capabilities

Ninguna capacidad existente cambia sus requisitos.

## Impact

Módulo planes, configuración de entidades MikroORM, una nueva migración PostgreSQL y pruebas de integración. No se agregan dependencias ni endpoints. Los contratos internos de las entidades cambian; los contratos HTTP existentes no cambian.

## Fuera de alcance

CRUD de planes, nuevos casos de uso, validación completa de RN-01 a RN-15, cambios en Entrenamiento, permisos, cambios de auditoría de las entidades existentes, edición de migraciones anteriores, commits, push, resolución del hilo del PR y archivado.
