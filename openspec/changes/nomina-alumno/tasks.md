# Tasks

## 1. Permiso y carga inicial

- [x] 1.1 Agregar `alumno:consultar-nomina` al catálogo y al seed de identidad, con asignación inicial solo a Administrador. Demostrar en una base aislada el alta, la reejecución sin duplicados y la conservación de concesiones existentes. Revisar las referencias activas al catálogo que afecte el permiso. (Carga inicial y autorización de la nómina de alumnos.)

## 2. Consulta y endpoint

- [x] 2.1 Implementar el DTO, caso de uso con mapper de aplicación y proyección plana en el repositorio de Alumno. Verificar con PostgreSQL real los datos de la cuenta dada de baja, las asignaciones nulas, los filtros combinados, el orden y el conteo. (Datos, filtros y paginación de la nómina de alumnos.)
- [x] 2.2 Registrar los proveedores y exponer `GET /api/alumnos/nomina` con el guard existente y Swagger. Verificar el contrato de respuesta, la página vacía, los parámetros inválidos, el acceso por permiso efectivo y la regresión de `GET /api/alumnos/asignados`. (Datos, filtros, paginación y autorización de la nómina de alumnos.)

## 3. Verificación técnica

- [x] 3.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn build`, `yarn check:docs` y `openspec validate nomina-alumno --strict`. Registrar el resultado real y cualquier limitación de infraestructura. (Todos los requisitos de la HU 25.)

## 4. Refactor de revisión de la nómina

- [x] 4.1 Reemplazar el caso de uso por el Query Object, definir el puerto, los criterios y la proyección en aplicación, y componer `Page<AlumnoNominaResult>`. Verificar con una prueba unitaria del contrato de aplicación que preserve filtros, proyección de Profesor y total de páginas. (Datos, filtros y paginación de la nómina de alumnos; H1–H3.)
- [x] 4.2 Extraer el lector MikroORM sin cambiar la consulta ni el conteo, conectarlo al controller mediante el Query Object y el token de DI, y eliminar el contrato anterior de la nómina. Verificar con las suites HTTP existentes sobre PostgreSQL el contrato, el conteo con filtros combinados, la página fuera del rango, la autorización y la regresión de HU 22. (Datos, filtros, paginación y autorización de la nómina de alumnos; H1–H3.)
- [x] 4.3 Ejecutar `openspec validate nomina-alumno --strict`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `git diff --check`. Sincronizar el índice con `codegraph sync -q .` y verificar que el diff no cambie el contrato HTTP, el seed, las entidades ni otros endpoints. Registrar resultados y eventuales bloqueos. (Todos los requisitos de la HU 25.)

**Evidencia del refactor:** 3 pruebas del Query Object; `yarn test` (852 pruebas, incluidas las integraciones con PostgreSQL 18) y `yarn test:e2e` (96 pruebas) en verde. Typecheck, lint (7 advertencias fuera del alcance, sin errores), validación estricta, referencias documentales, sincronización de CodeGraph y revisión del diff sin errores. La comparación con el commit previo al refactor confirmó que el cuerpo de la consulta y el conteo no cambiaron.
