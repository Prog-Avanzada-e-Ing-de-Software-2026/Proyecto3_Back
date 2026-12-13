# Tasks

## 1. Permiso y carga inicial

- [x] 1.1 Agregar `alumno:consultar-nomina` al catálogo y al seed de identidad, con asignación inicial solo a Administrador. Demostrar en una base aislada el alta, la reejecución sin duplicados y la conservación de concesiones existentes. Revisar las referencias activas al catálogo que afecte el permiso. (Carga inicial y autorización de la nómina de alumnos.)

## 2. Consulta y endpoint

- [x] 2.1 Implementar el DTO, caso de uso con mapper de aplicación y proyección plana en el repositorio de Alumno. Verificar con PostgreSQL real los datos de la cuenta dada de baja, las asignaciones nulas, los filtros combinados, el orden y el conteo. (Datos, filtros y paginación de la nómina de alumnos.)
- [x] 2.2 Registrar los proveedores y exponer `GET /api/alumnos/nomina` con el guard existente y Swagger. Verificar el contrato de respuesta, la página vacía, los parámetros inválidos, el acceso por permiso efectivo y la regresión de `GET /api/alumnos/asignados`. (Datos, filtros, paginación y autorización de la nómina de alumnos.)

## 3. Verificación técnica

- [x] 3.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn build`, `yarn check:docs` y `openspec validate nomina-alumno --strict`. Registrar el resultado real y cualquier limitación de infraestructura. (Todos los requisitos de la HU 25.)

## 4. Corrección del refactor de la nómina

- [x] 4.1 Alinear `AGENTS.md` y las guías activas con el patrón de Profesores y Entrenamientos: criterios tipados, factory de presentación, caso de uso y composición de la página. Verificar con `yarn check:docs` y lectura de los flujos y contratos; no migrar consumidores existentes. (Filtros y paginación de la nómina de alumnos.)
- [x] 4.2 Después de aprobar el diseño, deshacer la sustitución del caso de uso de `1e9b52e` sin reescribir historial. Definir los criterios y su factory de presentación; probar transferencia, ambos valores booleanos, ausencia y defaults. (Filtros y paginación de la nómina de alumnos; H1.)
- [x] 4.3 Restaurar el caso de uso como único ejecutor, separar criterios del puerto de lectura, actualizar el controller y DI, y conservar la proyección y el lector especializado. Verificar con un doble del puerto los criterios y resultados, y comparar el SQL y el conteo con la implementación anterior. (Datos, filtros y paginación de la nómina de alumnos; H1–H3.)
- [x] 4.4 Conservar en PostgreSQL real las verificaciones de conteo con filtros combinados y página fuera de rango. Ejecutar las suites existentes para probar aliases, bajas, contrato HTTP, permiso efectivo, HU 22 y carga inicial. (Datos, filtros, paginación, autorización y carga inicial del permiso de nómina de alumnos.)
- [x] 4.5 Ejecutar `openspec validate nomina-alumno --strict`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn build`, `yarn check:docs`, `git diff --check` y `codegraph sync -q .`. Registrar resultados reales y comprobar que el diff se limita al refactor y su documentación. (Todos los requisitos de la HU 25.)

**Evidencia histórica (refactor anterior, `1e9b52e`):** 852 pruebas en `yarn test` y 96 en `yarn test:e2e`; lint sin errores, con siete advertencias fuera del alcance. Estos resultados no verifican la corrección planificada.

**Evidencia de la corrección:** 8 pruebas enfocadas (5 de factory y 3 de caso de uso), 857 en `yarn test` con PostgreSQL 18 para integración y 96 en `yarn test:e2e`. Typecheck y build aprobados; lint sin errores y con las siete advertencias anteriores. El build se ejecutó en una copia temporal para preservar el `dist/` existente. Validación estricta, referencias documentales, `git diff --check` y sincronización de CodeGraph sin errores. El cuerpo SQL y el conteo coinciden con `19a429d` y `1e9b52e`; las regresiones HTTP y los contratos públicos se conservaron.
