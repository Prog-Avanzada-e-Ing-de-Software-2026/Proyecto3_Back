# Tasks

## 1. Dominio

- [x] 1.1 Escribir primero las pruebas de `Plan.darDeBaja`: completa `deletedAt`/`deletedById`/`updatedAt`/`updatedById` y rechaza una segunda baja; verificado con `plan.entity.spec.ts` (2 casos nuevos).
- [x] 1.2 Implementar `Plan.darDeBaja(actorId, momento)` y verificar que las pruebas del punto 1.1 pasan.

## 2. Persistencia

- [x] 2.1 Escribir primero la prueba de integración de `IPlanRepository.save`: baja lógica con auditoría, la fila permanece y las lecturas posteriores excluyen el plan; verificado en `test/integration/plan-registrar.spec.ts` contra PostgreSQL real.
- [x] 2.2 Implementar `save` en `IPlanRepository` y en `MikroOrmPlanRepository` con `@Transactional`, `persist` y `flush`; verificado con la prueba del punto 2.1.

## 3. Entrenamientos

- [x] 3.1 Escribir primero las pruebas de `ExistsEntrenamientosByPlanUseCase`: verdadero con un entrenamiento asociado y falso sin entrenamientos; verificado con `exists-entrenamientos-by-plan.use-case.spec.ts` (2 casos).
- [x] 3.2 Implementar `ExistsEntrenamientosByPlanUseCase` sobre el puerto de entrenamientos y exportarlo desde `EntrenamientosModule`; verificado con typecheck y las pruebas del punto 3.1.

## 4. Aplicación y autorización

- [x] 4.1 Escribir primero las pruebas unitarias de `DeletePlanUseCase`: éxito, `409` por entrenamientos, `403` por profesor no asignado y `404` por plan inexistente o dado de baja; verificado con `delete-plan.use-case.spec.ts` (5 casos).
- [x] 4.2 Implementar `DeletePlanUseCase` reutilizando `FindProfesorActivoByUsuarioIdUseCase`, `FindAlumnoByIdIncluyendoBajaUseCase` y el caso de uso de entrenamientos; verificado con las pruebas del punto 4.1.

## 5. Endpoint y contrato

- [x] 5.1 Escribir primero las pruebas HTTP de `DELETE /api/planes/:planId`: `204`, `409`, `401`, `403` y `404`; verificado en `../../../test/integration/planes.spec.ts` (7 escenarios).
- [x] 5.2 Implementar la ruta en `PlanesController` con `plan:eliminar`, Swagger y el registro del provider en `PlanesModule`; verificado con las pruebas del punto 5.1.

## 6. Verificación de integración

- [x] 6.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate delete-plan --strict`; verificado con Node 24, que es el runtime que exige Testcontainers.

## Evidencia

- `yarn typecheck`: pasa.
- `yarn lint`: 0 errores; 8 warnings preexistentes, ninguno introducido por este cambio.
- Suite completa (unitaria + integración): `npx node@24 node_modules/vitest/vitest.mjs run` → **90 archivos, 709 tests** en verde.
- Suite e2e: `npx node@24 node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts` → **6 archivos, 103 tests** en verde.
- Revisión de PR: RN-15 movida a la raíz (`Plan.asegurarPuedeDarseDeBaja`), auditoría asignada desde `DeletePlanUseCase`, existencia con `findOne`, Swagger de GET ajustado y deuda de concurrencia documentada para HU 8.
- `openspec validate delete-plan --strict`: válido.
- Runtime: el entorno tiene Node 22.14; Testcontainers/undici falla con esa versión, así que la verificación se ejecutó con `npx node@24` (Node 24.23.0), que es el `engines.node` del proyecto.
- Tests nuevos: dominio 2; `DeletePlanUseCase` 5; `ExistsEntrenamientosByPlanUseCase` 2; integración 1; e2e 7 escenarios.
