# Proposal

## Why

La HU 31 permite que un Profesor dado de baja vuelva a operar con su Usuario existente y conserve su historial.

## What Changes

- Exponer `POST /api/profesores/{id}/reactivar` para confirmar la reactivación del Profesor seleccionado en el frontend (HU 31).
- Reactivar el perfil y su Usuario en una sola transacción, con confirmación y auditoría de ambos registros que cambien (HU 31, RN-32 y RN-34).
- Incorporar `profesor:reactivar` al catálogo y asignarlo al rol Administrador en la carga inicial (HU 31).

## Capabilities

### Modified Capabilities

- `identidad-usuario` incorpora la operación de reactivación de Profesor con su cuenta de acceso.

## Impact

Módulos `profesores` y `auth`, catálogo inicial de permisos, API HTTP y documentación OpenAPI. Se usan las columnas existentes de actividad y auditoría.

## Fuera de alcance

Interfaz de selección y confirmación, reasignación de alumnos, alta de otra cuenta y restablecimiento de contraseña.
