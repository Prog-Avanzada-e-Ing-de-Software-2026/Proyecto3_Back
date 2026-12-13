# Proposal

## Why

La HU 19 permite corregir un perfil de Profesor ya identificado y actualizar el email de acceso de su Usuario asociado.

## What Changes

- Editar nombre, email, fecha de nacimiento, documento, teléfono y, cuando se envíe, fecha de ingreso con `PUT /api/profesores/{id}` (HU 19, RN-25 y RN-32).
- Confirmar la edición y conservar la unicidad del documento por tipo de perfil y del email entre usuarios, incluso frente a solicitudes concurrentes (HU 19, RN-25 y RN-32).

## Capabilities

### Modified Capabilities

- `identidad-usuario` incorpora la modificación de Profesor.

## Impact

Módulos `profesores` y `auth`, API HTTP y documentación OpenAPI. Se reutilizan los permisos y restricciones de unicidad existentes.

## Fuera de alcance

Nómina y búsqueda de profesores (HU 30), baja, reactivación, asignación de alumnos, cambios de contraseña y cambios de rol.
