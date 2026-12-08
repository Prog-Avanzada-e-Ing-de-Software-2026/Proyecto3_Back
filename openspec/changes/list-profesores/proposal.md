# Proposal

## Why

La HU 30 permite encontrar a un Profesor activo o dado de baja en un listado que reúne su información y el número de alumnos a su cargo.

## What Changes

- Exponer la nómina paginada en `GET /api/profesores`, con el permiso `profesor:consultar` (HU 30).
- Mostrar los datos del Profesor, su estado y la cantidad total de alumnos asignados, incluidos los dados de baja (HU 30, RN-26, RN-27 y RN-32).
- Permitir buscar por nombre, filtrar por estado y ajustar el tamaño de página. El sobre paginado representa la falta de resultados con una colección vacía (HU 30).

## Capabilities

### Modified Capabilities

- `identidad-usuario` incorpora la nómina de profesores y la consulta explícita de perfiles dados de baja.

## Impact

Módulo `profesores`, API HTTP y OpenAPI. La consulta reutiliza el permiso, la relación con `Usuario` y la asignación de `Alumno` existentes.

## Fuera de alcance

Operaciones de edición, baja o reactivación y la nómina general de alumnos y profesores de la HU 25.
