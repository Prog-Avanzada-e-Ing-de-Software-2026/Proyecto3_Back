# Proposal

## Why

La HU 23 permite que un administrador asigne o cambie el Profesor responsable de un Alumno para que tenga un responsable de su seguimiento. Hoy el alta admite un Profesor y la baja del Profesor desasigna a sus alumnos, pero no existe una operación para asignar o reasignar el Profesor de un Alumno ya registrado.

## What Changes

- Exponer `PUT /api/alumnos/{id}/profesor` con el permiso `alumno:asignar` para asignar un Profesor activo a un Alumno activo, tenga o no Profesor previo (HU 23; RN-26).
- Reutilizar `Alumno.asignarProfesor()` y `Profesor.asegurarPuedeRecibirAlumnos()` como única fuente de la regla de actividad, sin duplicarla en presentación, aplicación ni persistencia.
- Extender `IAlumnoRepository` con una lectura aislada para la asignación y una escritura transaccional que revalide el estado observado bajo bloqueo, para impedir asignaciones a Profesores inactivos, cambios sobre Alumnos inactivos y sobrescrituras silenciosas entre reasignaciones concurrentes.
- Reutilizar `GET /api/profesores` con `estado=activo`, `nombre`, `page` y `limit` para seleccionar al Profesor; no se crean endpoints, DTOs ni casos de uso de consulta.
- Otorgar `alumno:asignar` a Administrador en la carga inicial. El permiso ya existe en el catálogo; no se crea uno nuevo ni se amplían los roles Profesor o Alumno.
- Conservar planes, entrenamientos, autoría histórica y auditoría ajena: la reasignación modifica únicamente `Alumno.profesorAsignado` y la auditoría de edición del Alumno.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: incorpora la asignación y reasignación del Profesor de un Alumno, la reutilización de la selección de Profesores activos, la conservación de planes y entrenamientos, la asignación atómica frente a operaciones concurrentes y su auditoría (HU 23; RN-12, RN-26, RN-27, RN-28, RN-35).

## Impact

Módulos `alumnos` (helper de estado, resultado, caso de uso, puerto, adaptador MikroORM, DTO, controller y módulo) y `auth` (carga inicial de roles y permisos). Endpoint HTTP nuevo y su documentación OpenAPI. No hay migraciones: `Alumno.profesorAsignado` ya está mapeado a `profesor_asignado_id` con clave foránea e índice. No se agregan dependencias ni entidades.

## Fuera de alcance

- Frontend, comparación visual del Profesor actual y confirmación previa.
- Pruebas unitarias, de integración y de sistema: quedan para una etapa posterior y no se declaran en este cambio.
- Desasignar un Profesor enviando `null` o modificar otros datos del Alumno.
- Modificar planes, entrenamientos, series, estadísticas, historial de seguimiento o la autoría histórica de los planes.
- Registrar un historial de asignaciones o emitir eventos de dominio por bus, `@nestjs/cqrs`, subscribers o mensajería.
- Cambiar el Profesor de un Alumno inactivo, reactivar perfiles o alterar cuentas de Usuario.
- Renombrar o ampliar los permisos de Profesor y Alumno.
