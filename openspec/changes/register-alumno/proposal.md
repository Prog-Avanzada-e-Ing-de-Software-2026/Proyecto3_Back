# Proposal

## Why

El administrador necesita dar de alta a un alumno con acceso al sistema y un profesor activo asignado desde el inicio (HU 16).

## What Changes

- Agregar `POST /api/alumnos` con el permiso `alumno:crear`, validar el formulario y devolver el identificador y la confirmación del alta.
- Registrar al alumno activo y su Usuario con rol Alumno en una sola operación. Usar el documento como contraseña inicial sin exponerlo como credencial (RN-25, RN-32, RN-33).
- Exigir un profesor activo en el alta y reutilizar el listado de profesores para buscarlo por nombre. Mantener la desasignación que corresponde cuando se da de baja un profesor (RN-26, RN-27).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: alta de Alumno, validación de la identidad y del profesor asignado, y resultado observable ante conflictos (HU 16).

## Impact

Módulos Alumnos, Profesores y Auth; contrato HTTP y Swagger; permisos de los roles iniciales, si corresponde. No se prevén migraciones ni dependencias nuevas.

## Fuera de alcance

Frontend, modificación (HU 18), asignación o reasignación como operación independiente (HU 23) y reactivación (HU 24). No se modifica el contrato de la baja vigente ni se agrega otro listado de profesores.
