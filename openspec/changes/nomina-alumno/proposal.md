# Proposal

## Why

La HU 25 requiere que el Administrador pueda encontrar a un Alumno por nombre, estado o asignación a un Profesor y obtener el identificador del perfil para operar sobre él.

## What Changes

- Exponer `GET /api/alumnos/nomina` con los datos de la HU 25, incluidas las bajas, los perfiles sin Profesor y el email del Usuario asociado.
- Incorporar filtros combinables, búsqueda parcial por nombre y paginación con una respuesta vacía explícita.
- Agregar `alumno:consultar-nomina` al catálogo y asignarlo por defecto solo a Administrador, sin conceder acceso por nombre de rol. Mantener el rechazo de sesiones de cuentas dadas de baja (RN-34).

## Capabilities

### Modified Capabilities

- `identidad-usuario`: incorpora la consulta de nómina, su autorización y la asignación inicial del permiso.

## Impact

Módulos de alumnos y autorización, carga inicial de identidad y contrato HTTP/OpenAPI. La sección HU 25 de `docs/dominio/User Stories.md` en la rama actual ya contiene los criterios funcionales del adjunto; no requiere reescritura.

## Fuera de alcance

Frontend, casos oficiales del plan de pruebas y operaciones de alta, edición, baja, reactivación o asignación. No se cambia la consulta de asignados de la HU 22 ni el acceso a planes y entrenamientos definido por RN-35. No se agregan migraciones, dependencias ni filtros fuera del contrato propuesto.
