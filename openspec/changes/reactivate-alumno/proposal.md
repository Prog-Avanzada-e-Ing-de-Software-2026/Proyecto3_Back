# Proposal

## Why

La HU 24 permite que un Alumno dado de baja retome su entrenamiento conservando su historial, reutilizando su Usuario existente. Hoy la reactivación de Profesor (HU 31) ya está implementada, pero no existe una operación equivalente para el Alumno: `Alumno.reactivar()` solo cambia el estado del perfil y la baja conjunta de la cuenta no tiene contraparte de reactivación.

## What Changes

- Exponer `POST /api/alumnos/{id}/reactivar` para confirmar la reactivación del Alumno ya identificado por la nómina vigente de la HU 25.
- Completar `Alumno.reactivar()` con la RN-31: conservar el Profesor asignado únicamente si sigue activo; en cualquier otro caso dejar al Alumno sin Profesor.
- Reactivar el perfil y su Usuario existente en una sola transacción, con confirmación del estado esperado y auditoría del actor en los registros que cambian (HU 24; RN-32, RN-34).
- Asignar de forma aditiva a Administrador el permiso `alumno:reactivar`, que ya existe en el catálogo y en los permisos iniciales pero no en los roles iniciales.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: incorpora la reactivación de Alumno con su cuenta de acceso, la conservación condicional de la asignación de Profesor y el permiso efectivo que autoriza la operación (HU 24).

## Impact

Módulos `alumnos` (entidad, puerto, adaptador, caso de uso, resultado, controller y módulo) y `auth` (lectura de la cuenta existente, ya disponible). Carga inicial del catálogo de identidad. Contrato HTTP y documentación OpenAPI. No hay migraciones, campos nuevos ni dependencias adicionales: se reutilizan las columnas de actividad y auditoría existentes.

## Fuera de alcance

- Alta de un `Alumno` o de un `Usuario` nuevos, contraseña por defecto, restablecimiento de contraseña, emisión de tokens y cambios de email o rol.
- Modificación de datos personales ni de `fechaIngreso` (HU 18).
- Asignación o recuperación de Profesor: no se crea una asignación nueva ni se rehace la que la baja de un Profesor eliminó (HU 23; RN-26, RN-27).
- Modificación de planes, fechas de plan, entrenamientos, series, estadísticas o historial de seguimiento.
- Implementación de la HU 16, HU 20, HU 21, HU 23 o HU 25, y refactor de la HU 31.
- Migraciones, event bus, colas, listeners, suscriptores del ORM o nuevas dependencias.
