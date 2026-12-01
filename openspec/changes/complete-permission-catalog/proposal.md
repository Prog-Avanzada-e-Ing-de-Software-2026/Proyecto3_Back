# Proposal

## Why

El catálogo declara siete permisos de autorización, pero no anticipa las operaciones de gestión previstas por el dominio y las HU del MVP. El usuario autorizó incorporarlas antes de sus endpoints, como excepción acotada a AGENTS.md §5.10, sin tocar los roles ni sus asignaciones.

## What Changes

- Agregar 33 permisos de gestión a los siete actuales, conservando claves en mayúsculas y valores `recurso:acción`.
- Cubrir planes (HU 1, 6 y 7), alumnos y profesores (HU 16–21 y 23–25) y los cinco catálogos (HU 2 y 26–29).
- Mantener sincronizada la carga inicial de permisos, sin cambiar `NOMBRES_ROL`, `ROLES_INICIALES` ni ninguna asignación existente o predeterminada.
- Conservar las consultas de información propia o de alumnos asignados bajo sus reglas de rol y pertenencia; no crear permisos para autenticación ni recuperación de contraseña.
- Documentar la excepción local en AGENTS.md. No modificar las instrucciones globales del usuario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: ampliar el catálogo requerido y preservar la carga idempotente y los roles sin cambios.

## Impact

`src/modules/auth/domain/catalogos.ts`, la lista `PERMISOS_INICIALES` de `src/seeder/catalogo-identidad.seed.ts`, pruebas del catálogo y seed y la convención local de permisos. Sin migraciones, dependencias ni endpoints nuevos. Los permisos declarados pasan a estar protegidos por la regla existente de nombres requeridos; no conceden acceso hasta asignarse explícitamente en otro cambio.

El delta vigente de `add-roles-permisos-endpoints` reemplazó los nombres históricos de la spec principal por los siete actuales. Este cambio se aplica después de ese delta y conserva sus reglas de unicidad e inmutabilidad, sin editar ni archivar cambios ajenos.

## Fuera de alcance

Modificar roles, asignar permisos nuevos, ejecutar seeds sobre una base real, crear endpoints, cambiar reglas de autorización o pertenencia, alterar el dominio, publicar, commitear o archivar el cambio. La implementación requiere un pedido posterior explícito.
