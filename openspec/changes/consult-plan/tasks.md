# Tasks

## 1. Fecha y lectura

- [x] 1.1 Escribir primero la prueba unitaria de `fechaHoyArgentina` con un instante fijo cerca de la medianoche y verificar que devuelve el día de Argentina; implementar el helper en `common/application/tiempo/`.
- [x] 1.2 Escribir primero las pruebas de integración del lector `findVigenteByAlumno`: extremos inclusivos, exclusión de plan finalizado, futuro, dado de baja y de otro alumno. Verificar que fallan.
- [x] 1.3 Implementar `IPlanRepository.findVigenteByAlumno` con el populate y el filtro `deletedAt: null`; verificar las pruebas del punto 1.2.

## 2. Autorización y caso de uso

- [x] 2.1 Escribir primero las pruebas del `ConsultaPlanesValidator`: alumno titular, alumno ajeno, profesor asignado y profesor no asignado. Verificar que fallan.
- [x] 2.2 Implementar `ConsultaPlanesValidator` en `domain/services/` y verificar las pruebas del punto 2.1.
- [x] 2.3 Escribir primero las pruebas unitarias de `GetPlanVigenteUseCase`: resolución del actor, perfil inactivo, alumno inexistente o inactivo, ausencia de plan vigente, orden y fotos. Verificar que fallan.
- [x] 2.4 Implementar `GetPlanVigenteUseCase`, el mapper, `PlanVigenteResult` y `PlanVigenteParamsDto`; verificar las pruebas del punto 2.3.

## 3. Endpoint y permisos

- [x] 3.1 Escribir primero las pruebas HTTP con NestJS: `401` sin sesión, `403` sin permiso, `403` alumno ajeno, `403` profesor no asignado, `200` alumno titular, `200` alumno sin profesor asignado, `200` profesor asignado, `404` sin plan vigente y fotos firmadas. Verificar que fallan.
- [x] 3.2 Implementar el endpoint `GET /api/planes/vigente/:alumnoId` con `plan:consultar`, Swagger y el registro en `AppModule` si hace falta; verificar las pruebas del punto 3.1.
- [x] 3.3 Agregar `plan:consultar` a `ROLES_INICIALES` para `Profesor` y `Alumno` y verificar con una prueba de integración que la reconciliación es idempotente, asigna el permiso faltante y no quita los existentes.

## 4. Verificación

- [x] 4.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate consult-plan --strict`; registrar la evidencia por escenario y confirmar que cada requisito tiene su prueba.

## Workflow follow-up

- Implementar después de `register-plan`. Si se adelanta, incorporar la reconciliación de roles y el registro de `PlanesModule` sin duplicar `GET /api/alumnos/asignados`.
- Crear la rama `feature/consult-plan` desde `develop`.
- Commits por unidad de trabajo con `Refs: openspec/changes/consult-plan`.
- Archivar el cambio después de la aprobación y la verificación del usuario.

## Evidencia

- 1.1: `fecha-hoy-argentina.spec.ts` (3/3).
- 1.2-1.3: tres casos del lector en `plan-registrar.spec.ts` (extremos, exclusiones, sin vigente).
- 2.1-2.2: `consulta-planes.validator.spec.ts` (4/4).
- 2.3-2.4: `get-plan-vigente.use-case.spec.ts` (6/6); el contrato del vigente afirma `fechaDesde`, `fechaHasta`, `fechaRegistro` y `comentario`.
- 3.1-3.2: `planes.e2e-spec.ts` agrega 10 escenarios HTTP (35/35 en total); el alumno objetivo inactivo responde 404.
- 3.3: `seeder.spec.ts` reconcilia `plan:consultar` para Profesor y Alumno (13 asignaciones).
