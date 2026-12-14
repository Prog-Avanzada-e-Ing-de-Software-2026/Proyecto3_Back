# Proposal

## Why

La HU 4 exige que un alumno consulte el historial de sus planes y que un profesor consulte el de un alumno asignado, con todos los planes (finalizados, vigente y futuros), su objetivo, el profesor autor y la situación. El backend ya tiene el listado por actor y el detalle por identificador, pero el listado no se filtra por alumno ni devuelve el autor ni la situación.

## What Changes

- Extender `GET /api/planes` con el filtro opcional `alumnoId` para consultar el historial de un alumno.
- Agregar a cada fila el `profesor` autor y la `situacion` calculada: `finalizado`, `vigente` o `futuro`.
- Autorizar el historial: el alumno solo el propio; el profesor solo el de un alumno activo que tenga asignado; un alumno o profesor inactivo no consulta.
- Mantener el detalle existente `GET /api/planes/:planId`, que ya devuelve la estructura completa y las fotos.
- Cubrir con pruebas la autorización, la situación, el orden, la paginación y el detalle.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `planes`: el listado suma el filtro por alumno, el profesor autor y la situación; no cambia el alta, el plan vigente ni el detalle.

## Impact

- **Endpoint:** `GET /api/planes?page&limit&alumnoId`.
- **Módulo `planes`:** DTO de listado, caso de uso, lector paginado, resultado y mapper.
- **Base de datos:** sin migración; la situación se calcula con `fechaHoyArgentina`.
- **Frontend:** habilita la pantalla de historial por alumno y el origen de una futura copia; no implementa la copia.

## Fuera de alcance

- Copia de plan en el servidor o en el cliente.
- Edición, eliminación y filtros por rango de fechas.
- Cambios en el alta, el plan vigente o el detalle, que ya existen.
- Cambios de esquema o permisos.
