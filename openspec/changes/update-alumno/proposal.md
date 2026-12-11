# Proposal

## Why

La HU 18 permite corregir los datos de un Alumno ya identificado y actualizar el email de acceso de su Usuario asociado, manteniendo la información personal vigente. Hoy el alta y la baja de Alumno existen, pero no hay forma de editar sus datos personales ni de precargar el formulario de edición desde la nómina.

## What Changes

- Editar nombre, email, fecha de nacimiento, documento, teléfono, observaciones y, cuando se envíe, fecha de ingreso con `PUT /api/alumnos/{id}` (HU 18; RN-25).
- Conservar la fecha de ingreso y las observaciones cuando se omiten; `observaciones: null` las elimina. La edición no permite cambiar el Profesor asignado, el rol, la contraseña ni el estado del Alumno.
- Confirmar la edición del Alumno y del email de su Usuario en una sola transacción, conservando la unicidad del documento por tipo de perfil y del email entre usuarios, incluso frente a solicitudes concurrentes (HU 18; RN-25).
- Ampliar la nómina de alumnos con `fechaIngreso` y `observaciones` para precargar el formulario de edición sin un endpoint adicional.
- Asignar de forma aditiva a Administrador el permiso `alumno:editar`, que ya existe en el catálogo y en los permisos iniciales pero no en los roles iniciales.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: incorpora la modificación de Alumno con su cuenta de acceso, la unicidad de documento y email al editar, la auditoría del cambio y los datos editables expuestos por la nómina (HU 18; RN-25).

## Impact

Módulos `alumnos` (entidad, contrato de entrada, servicio de unicidad, puerto, adaptador, caso de uso, resultado, DTO, controller y módulo) y `auth` (preparación del email existente). Carga inicial del catálogo de identidad. Contrato HTTP y documentación OpenAPI. No hay migraciones, entidades nuevas ni dependencias adicionales: se reutilizan el esquema, las restricciones únicas y las columnas de auditoría existentes.

## Fuera de alcance

- Alta, baja o reactivación de Alumno y de su Usuario.
- Cambio del Profesor asignado, del rol, de la contraseña o del estado del Alumno y de su cuenta.
- Restablecimiento de contraseña, emisión de tokens y cambios en la forma de autenticación.
- Modificación de planes, entrenamientos, series, estadísticas o historial de seguimiento.
- Una nueva funcionalidad de búsqueda: la nómina existente sigue siendo el punto de selección.
- Implementación de otras historias, refactor transversal de Alumno y Profesor o generalización de sus contratos.
- Migraciones, event bus, colas, listeners, suscriptores del ORM o nuevas dependencias.
