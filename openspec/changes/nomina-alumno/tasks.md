# Tasks

## 1. Permiso y carga inicial

- [x] 1.1 Agregar `alumno:consultar-nomina` al catálogo y al seed de identidad, con asignación inicial solo a Administrador. Demostrar en una base aislada el alta, la reejecución sin duplicados y la conservación de concesiones existentes. Revisar las referencias activas al catálogo que afecte el permiso. (Carga inicial y autorización de la nómina de alumnos.)

## 2. Consulta y endpoint

- [x] 2.1 Implementar el DTO, caso de uso con mapper de aplicación y proyección plana en el repositorio de Alumno. Verificar con PostgreSQL real los datos de la cuenta dada de baja, las asignaciones nulas, los filtros combinados, el orden y el conteo. (Datos, filtros y paginación de la nómina de alumnos.)
- [x] 2.2 Registrar los proveedores y exponer `GET /api/alumnos/nomina` con el guard existente y Swagger. Verificar el contrato de respuesta, la página vacía, los parámetros inválidos, el acceso por permiso efectivo y la regresión de `GET /api/alumnos/asignados`. (Datos, filtros, paginación y autorización de la nómina de alumnos.)

## 3. Verificación técnica

- [x] 3.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn build`, `yarn check:docs` y `openspec validate nomina-alumno --strict`. Registrar el resultado real y cualquier limitación de infraestructura. (Todos los requisitos de la HU 25.)
