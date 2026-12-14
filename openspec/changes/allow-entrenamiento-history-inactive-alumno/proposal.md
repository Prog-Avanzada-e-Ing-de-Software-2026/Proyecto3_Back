# Proposal

## Why

La API de historial y detalle bloquea la consulta de los entrenamientos de un alumno dado de baja. La RN-35 permite que el profesor siga consultándolos mientras la asignación esté vigente.

## What Changes

- Permitir que un profesor activo con el permiso de consulta vea el historial y el detalle de entrenamientos de sus alumnos asignados, incluso cuando el titular haya sido dado de baja (HU 9, RN-29, RN-34 y RN-35).
- Actualizar el criterio de aceptación de la HU 9 y verificar la conservación del historial, el acceso del profesor asignado y el rechazo de accesos ajenos.

## Capabilities

### New Capabilities

### Modified Capabilities

- `entrenamientos` amplía la autorización de historial y detalle para el profesor asignado. El requisito de base está en el delta integrado `add-entrenamiento-queries`.

## Impact

- `GET /api/entrenamientos/historial/:alumnoId` y `GET /api/entrenamientos/:entrenamientoId`.
- Validación de acceso, resolución del titular en el listado y pruebas de dominio e integración HTTP.

## Fuera de alcance

- Registro de entrenamientos, última carga, consultas de planes, listados de alumnos y cambios en el estado de una sesión.
- Cambios en el esquema, la asignación de profesores o la interfaz.
