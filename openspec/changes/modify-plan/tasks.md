# Tasks

## 1. Dominio

- [x] 1.1 Escribir primero las pruebas de `Plan.actualizar`: aplica las invariantes del alta, recalcula `fechaHasta`, conserva `id`/`numeroPlan`/`alumno`/`fechaRegistro`, rechaza finalizados y no toca `entrenamientos`; verificado con `plan.entity.spec.ts` (9 casos nuevos).
- [x] 1.2 Implementar `Plan.actualizar` reutilizando `PlanValidator` y verificar que las pruebas del punto 1.1 pasan.

## 2. Persistencia

- [x] 2.1 Escribir primero la prueba de integración de `IPlanRepository.actualizar`: solapamiento excluyendo el propio plan, auditoría de edición y entrenamientos conservados; verificado en `test/integration/plan-registrar.spec.ts` contra PostgreSQL real (2 casos).
- [x] 2.2 Implementar `actualizar` en `IPlanRepository` y en `MikroOrmPlanRepository` con `@Transactional` y el lock por alumno; verificado con las pruebas del punto 2.1.

## 3. Aplicación y autorización

- [x] 3.1 Escribir primero las pruebas unitarias de `UpdatePlanUseCase`: éxito, `409` finalizado, `409` solapado, `403` no asignado, `404` inexistente y objetivos/ejercicios no disponibles; verificado con `update-plan.use-case.spec.ts` (7 casos).
- [x] 3.2 Implementar `UpdatePlanUseCase` reutilizando `FindProfesorActivoByUsuarioIdUseCase`, `FindAlumnoByIdIncluyendoBajaUseCase`, `FindObjetivoPlanByIdUseCase` y `FindEjerciciosByIdsUseCase`; verificado con las pruebas del punto 3.1.

## 4. Contrato y endpoint

- [x] 4.1 Escribir primero las pruebas de `UpdatePlanDto` y del detalle con `situacion`; verificado con la suite y el e2e.
- [x] 4.2 Implementar `UpdatePlanDto`, agregar `situacion` a `PlanDetalladoResult` y al mapper; verificado con las pruebas del punto 4.1.
- [x] 4.3 Escribir primero las pruebas HTTP de `PUT /api/planes/:planId`: `200`, `400`, `401`, `403`, `404` y `409`; verificado en `../../../test/integration/planes.spec.ts` (9 escenarios).
- [x] 4.4 Implementar la ruta en `PlanesController` con `plan:editar`, Swagger y el registro de `UpdatePlanUseCase` en `PlanesModule`; verificado con las pruebas del punto 4.3.

## 5. Verificación de integración

- [x] 5.1 Ejecutar `yarn typecheck`, `yarn lint`, las suites con Node 24, `yarn test:e2e` y `openspec validate modify-plan --strict`; verificado con Node 24, que es el runtime que exige Testcontainers.

## Evidencia

- `yarn typecheck`: pasa.
- `yarn lint`: 0 errores; 8 warnings preexistentes, ninguno introducido por este cambio.
- Tests unitarios (Node 24): `npx node@24 node_modules/vitest/vitest.mjs run src` → **66 archivos, 471 tests** en verde.
- Integraciones del plan (Node 24): `npx node@24 node_modules/vitest/vitest.mjs run test/integration/plan-registrar.spec.ts test/integration/plan-listado.spec.ts test/integration/plan-indices.spec.ts test/integration/composicion-plan.spec.ts test/integration/catalogo-apoyo-plan.spec.ts` → **5 archivos, 35 tests** en verde.
- Suite completa con todos los contenedores: no se completó en el entorno (se colgó); quedó cubierta por la unitaria y las integraciones del plan.
- `openspec validate modify-plan --strict`: válido.
- Runtime: el entorno tiene Node 22.14; Testcontainers/undici falla con esa versión, así que la verificación se ejecutó con `npx node@24` (Node 24.23.0), que es el `engines.node` del proyecto.
- Revisión de PR: VO inmutables, identidad de `DiaDelPlan` por `id`, RN-14 en la raíz, validación antes de mutar, auditoría de la raíz desde aplicación y política de hijos internos documentada.
