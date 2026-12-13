# Tasks

## 1. Contrato y lectura

- [x] 1.1 Agregar `alumnoId` a `ListPlanesDto` y `ListPlanesUseCase`, y `profesor`/`situacion` a `PlanListadoResult`; probar que el listado sin filtro conserva el contrato actual.
- [x] 1.2 Agregar `alumnoId` a `ListPlanesQuery`, filtrar por alumno en el lector y poblar `profesor`; probar el historial de un alumno y la exclusión de ajenos y bajas.
- [x] 1.3 Calcular `situacion` con `fechaHoyArgentina` en el mapper; probar finalizado, vigente, futuro y los extremos inclusivos.

## 2. Autorización y HTTP

- [x] 2.1 Probar y ajustar la autorización del historial: alumno titular, alumno ajeno, profesor asignado, profesor no asignado, alumno inexistente o inactivo.
- [x] 2.2 Exponer `alumnoId` en el controller y Swagger; verificar `GET /api/planes?alumnoId=` con `200`, `403` y `404`.
- [x] 2.3 Verificar con el detalle existente que un plan finalizado del historial devuelve la estructura completa y las fotos.

## 3. Verificación

- [x] 3.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-plan-history --strict`; registrar la evidencia por escenario.

## Evidencia

- 1.1-1.3: `list-planes.use-case.spec.ts` (5 casos), `plan-listado.spec.ts` (6 casos) y `plan-listado.mapper.spec.ts` (bordes de situación); el e2e de `GET /api/planes?alumnoId=` cubre las tres situaciones ordenadas.
- 2.1-2.3: `../../../test/integration/planes.spec.ts` agrega 4 escenarios de historial, uno de alumno inactivo y uno de detalle finalizado; el detalle conserva la estructura completa.
- 3.1: `yarn typecheck`, `yarn lint`, `yarn test` (75 archivos, 559 tests), `yarn test:e2e` (96 tests) y `openspec validate add-plan-history --strict` en verde.
