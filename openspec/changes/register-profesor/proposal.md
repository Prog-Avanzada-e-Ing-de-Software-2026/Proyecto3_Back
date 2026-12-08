# Proposal

## Why

El administrador necesita dar de alta profesores para que puedan acceder al sistema y gestionar los planes y el seguimiento de sus alumnos. La HU 17 requiere crear el perfil y su identidad de acceso en la misma operación.

## What Changes

- Incorporar `POST /profesores` con el permiso existente `profesor:crear` y confirmación de alta mediante HTTP 201.
- Recibir nombre, número de DNI de siete u ocho dígitos sin separadores, número de teléfono, fecha de nacimiento y email. Aceptar `fechaIngreso` como instante opcional, con el momento del alta como valor por defecto. El perfil nace activo.
- Rechazar documentos ya usados por otro Profesor y emails ya usados por cualquier Usuario, incluidas las bajas. El documento se compara dentro de Profesor (HU 17, RN-25).
- Crear el Usuario con rol Profesor y su documento como credencial inicial. Confirmar o revertir Usuario y Profesor juntos (HU 17).

## Fuera de alcance

Alta de alumnos, edición y baja de profesores, asignación de alumnos, envío de credenciales y cambios a las políticas de contraseñas elegidas por el usuario.

## Capabilities

### New Capabilities

### Modified Capabilities

- `identidad-usuario` incorpora el alta HTTP de Profesor y aplica los requisitos existentes de vínculo de perfil, unicidad, fechas y auditoría.

## Impact

- Presentación HTTP y Swagger de Profesores, caso de uso y repositorio de Profesor, y reutilización de la lógica de alta de Usuario en Identidad.
- Se aprovechan el esquema, las restricciones de unicidad y el catálogo de permisos ya presentes en `develop`.
