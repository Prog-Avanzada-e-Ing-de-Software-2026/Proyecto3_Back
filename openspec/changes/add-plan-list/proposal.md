# Proposal

## Why

La pantalla P-04 del frontend necesita listar los planes del profesor y abrir el detalle de uno. Hoy el backend solo expone el alta y el plan vigente por alumno (`GET /api/planes/vigente/:alumnoId`); no hay forma de obtener el conjunto de planes ni un plan por identificador.

## What Changes

- Agregar `GET /api/planes` para listar los planes del actor autenticado: el profesor ve los de sus alumnos asignados y el alumno ve los propios. Con paginación y orden estable.
- Agregar `GET /api/planes/:planId` para consultar un plan por identificador con sus bloques, días y prescripciones, autorizado para el alumno titular o su profesor asignado.
- Reutilizar la resolución de perfil, la autorización y el mapper del plan vigente; no duplicar la estructura de respuesta.
- Cubrir con pruebas de aplicación, persistencia y HTTP los filtros por actor, la exclusión de bajas, la paginación, el orden y el detalle.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `planes`: agrega el listado paginado y la consulta por identificador a la capacidad existente de alta y plan vigente.

## Impact

- **Endpoints:** `GET /api/planes` (`plan:consultar`) y `GET /api/planes/:planId` (`plan:consultar`).
- **Módulo `planes`:** lector paginado, caso de uso de listado, caso de uso de detalle, DTO de consulta y rutas.
- **Base de datos:** sin migración; se usan las tablas y relaciones existentes.
- **Frontend:** habilita la pantalla P-04 y el detalle de un plan; no cambia el alta ni el plan vigente.
- **Permisos:** `plan:consultar` ya está en el catálogo y asignado a Profesor y Alumno.

## Fuera de alcance

- Filtros «Personalizados» y «Copias»: el modelo no distingue el origen de un plan.
- Copia de plan en el servidor: sigue siendo un flujo del cliente sobre el alta.
- Edición, eliminación, historial por rango de fechas y plan vigente: ya tienen su alcance o pertenecen a otros cambios.
- Cambios de esquema, migraciones y nuevos permisos.
