# Tasks

## 1. Lectura y detalle

- [x] 1.1 Escribir primero las pruebas de integración del lector `IPlanesListadosReader`: profesor con alumnos asignados, alumno propio, exclusión de planes dados de baja y de alumnos ajenos, orden y paginación. Verificar que fallan.
- [x] 1.2 Implementar `IPlanesListadosReader` y su adaptador MikroORM con el populate de alumno, objetivo, prescripciones y días; verificar las pruebas del punto 1.1.
- [x] 1.3 Agregar `IPlanRepository.findById` con el populate del plan vigente y probar que devuelve el agregado con días, ejercicios, prescripciones y fotos disponibles. Verificar que el plan dado de baja no se devuelve.
- [x] 1.4 Probar que el listado general del profesor excluye los planes de otro autor para el mismo alumno y que el historial con `alumnoId` los incluye; documentar la decisión de RN-13 en el design. Evidencia: `plan-listado.spec.ts` y design D3.

## 2. Aplicación y autorización

- [x] 2.1 Escribir primero las pruebas unitarias de `ListPlanesUseCase`: actor profesor, actor alumno, proyección de semanas y días, y página vacía. Verificar que fallan.
- [x] 2.2 Implementar `ListPlanesUseCase`, `PlanListadoResult` y su mapper; verificar las pruebas del punto 2.1.
- [x] 2.3 Escribir primero las pruebas unitarias de `GetPlanDetalleUseCase`: plan existente, plan inexistente o dado de baja, alumno inactivo, alumno titular, profesor asignado y profesor ajeno. Verificar que fallan.
- [x] 2.4 Implementar `GetPlanDetalleUseCase` reutilizando `ResolveActorPerfilHelper`, `ConsultaPlanesValidator` y `toPlanVigente`; verificar las pruebas del punto 2.3.

## 3. Endpoints y contrato

- [x] 3.1 Escribir primero las pruebas HTTP con NestJS: `GET /api/planes` con `200` para profesor y alumno, `401`, `403` sin permiso, `400` por paginación inválida; `GET /api/planes/:planId` con `200`, `403` ajeno y `404` inexistente o dado de baja. Verificar que fallan.
- [x] 3.2 Implementar `ListPlanesDto`, `PlanParamsDto`, los controllers `GET /api/planes` y `GET /api/planes/:planId` con `plan:consultar`, Swagger y el orden de rutas que preserva `vigente/:alumnoId`; verificar las pruebas del punto 3.1.
- [x] 3.3 Registrar los providers y exports necesarios en `PlanesModule` y verificar que la aplicación arranca con las rutas nuevas.

## 4. Verificación

- [x] 4.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-plan-list --strict`; registrar la evidencia por escenario y confirmar que cada requisito tiene su prueba.

## Evidencia

- 1.1-1.4: `test/integration/plan-listado.spec.ts` (6 casos) y `MikroOrmPlanRepository.findById`; el caso `[RN-13]` fija el filtro por autor del listado general.
- 2.1-2.2: `list-planes.use-case.spec.ts` (2 casos).
- 2.3-2.4: `get-plan-detalle.use-case.spec.ts` (5 casos).
- 3.1-3.3: `test/planes.e2e-spec.ts` agrega escenarios HTTP de listado y detalle (35/35 en total), incluido el alumno inactivo con `404`.
- 4.1: `yarn typecheck`, `yarn lint`, `yarn test` (75 archivos, 559 tests), `yarn test:e2e` (96 tests) y `openspec validate add-plan-list --strict` en verde.
