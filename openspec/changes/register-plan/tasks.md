# Tasks

## 1. Esquema y agregado

- [x] 1.1 Crear la migración con `comentario`, `btree_gist`, la restricción de exclusión por alumno y el índice único parcial de numeración; verificar `yarn db:migration:up`, `yarn db:migration:down` y `yarn db:migration:check` sobre PostgreSQL 18 temporal, y que la suite de migraciones pasa. Evidencia: `Migration20261203120000`, suite `test/integration/migracion.spec.ts` en verde (5/5) con Ryuk desactivado por permisos del socket en el entorno.
- [x] 1.2 Escribir primero las pruebas unitarias de `Plan.crear` que fallan: bloques vacíos, días fuera de 1 a 5, semanas fuera de 4 a 12, ejercicio repetido por día y prescripciones incompletas o inválidas, con tags `[RN-01]` a `[RN-07]`. Verificar que fallan por ausencia de la validación. Evidencia: RED con 27 fallas por `Plan.crear` ausente.
- [x] 1.3 Implementar `Plan.comentario`, `Plan.asignarNumero`, `Plan.crear` y `CrearPlan` con el cálculo de `fechaHasta`, la normalización del comentario y la auditoría de los hijos; verificar que las pruebas del punto 1.2 pasan y que el typecheck compila. Evidencia: `plan.entity.spec.ts` en verde (26/26) y `yarn typecheck` sin errores.
- [x] 1.4 Documentar en el design o en el JSDoc del agregado las decisiones de orden posicional y de fecha inclusiva, y verificar que no se agregan referencias `RN-nn` en comentarios de producción. Evidencia: JSDoc de `Plan.crear`; sin `RN-nn` en código de producción.

## 2. Lecturas de apoyo

- [x] 2.1 Reutilizar `FindAlumnoByIdUseCase` y su repositorio, que ya devuelven el perfil con `profesorAsignado` cargado; verificar con una prueba que un id inexistente devuelve `null` y que la asignación viene poblada. No crear un módulo ni un caso de uso duplicado. Evidencia: `test/integration/alumnos-asignados.spec.ts`.
- [x] 2.2 Escribir primero las pruebas de `ListAlumnosAsignadosUseCase` y del lector paginado: exclusión de otros profesores y de alumnos dados de baja, búsqueda parcial con acentos, orden estable y página vacía. Verificar que fallan antes de implementar. Evidencia: prueba unitaria del caso de uso y de integración del lector.
- [x] 2.3 Implementar el lector `IAlumnosAsignadosReader` con `PartialMatchQueryHelper` y `PaginationQueryHelper`, el caso de uso, el DTO de consulta, el mapper, el resultado y el controller `GET /api/alumnos/asignados` con Swagger; verificar las pruebas del punto 2.2 y la suite de integración con PostgreSQL. Evidencia: `test/integration/alumnos-asignados.spec.ts` en verde (7/7).
- [x] 2.4 Reutilizar `FindProfesorActivoByUsuarioIdUseCase` y su repositorio para resolver el perfil del profesor autenticado; verificar con una prueba que devuelve solo perfiles activos y `null` si no existe. No crear un caso de uso duplicado. Evidencia: incluida en la suite de integración.
- [x] 2.5 Crear `ObjetivosPlanModule` con `FindObjetivoPlanByIdUseCase`, `ListObjetivosPlanUseCase`, puerto paginado, DTO, mapper, resultado, controller `GET /api/objetivos-plan` y Swagger; verificar con pruebas unitarias y de integración la exclusión de dados de baja, el orden y la paginación. Evidencia: `test/integration/catalogo-apoyo-plan.spec.ts` y prueba unitaria del caso de uso.
- [x] 2.6 Agregar `FindEjerciciosByIdsUseCase` y `IEjerciciosRepository.findByIds` que devuelven un conjunto de ejercicios vigentes en una sola lectura, exportar el caso de uso desde `EjerciciosModule` y verificar con una prueba unitaria del puerto y una de integración que los dados de baja quedan afuera. Evidencia: prueba unitaria y caso de integración en `catalogo-apoyo-plan.spec.ts`.

## 3. Alta

- [x] 3.1 Escribir primero las pruebas de integración del puerto `registrar`: numeración sucesiva incluyendo planes dados de baja, solapamiento inclusivo rechazado, plan contiguo y futuro aceptados, y dos altas concurrentes donde exactamente una gana. Verificar que fallan antes del adaptador. Evidencia: `test/integration/plan-registrar.spec.ts` en verde (3/3).
- [x] 3.2 Implementar `IPlanRepository.registrar` con `@Transactional`, `pg_advisory_xact_lock`, cálculo del número, verificación de solapamiento y persistencia del agregado completo; verificar las pruebas del punto 3.1 y que las restricciones de la migración rechazan una inserción directa inválida. Evidencia: `MikroOrmPlanRepository` con SQL ligado a la transacción; concurrencia con una sola alta ganadora.
- [x] 3.3 Escribir primero las pruebas unitarias de `CreatePlanUseCase`: orden de resolución, `403` por perfil inactivo, `403` por alumno no asignado, `409` por alumno inactivo, `400` por objetivo o ejercicio no disponible, armado del agregado y firma de fotos. Evidencia: `create-plan.use-case.spec.ts` en verde (7/7).
- [x] 3.4 Implementar `CreatePlanDto` con mensajes en español, `CreatePlanUseCase`, el mapper de respuesta con foto, el resultado y el controller `POST /api/planes` con `plan:crear` y Swagger; verificar las pruebas del punto 3.3. Evidencia: módulo `planes`, DTO, mapper, Swagger y controller.
- [x] 3.5 Escribir primero las pruebas e2e del alta: `201` con plan registrado, `400` de DTO y de `numeroPlan`, `401` sin sesión, `403` sin permiso o con alumno ajeno, `409` por solapamiento y `409` por alumno inactivo. Evidencia: `../../../test/integration/planes.spec.ts` en verde (8/8).

## 4. Permisos y seed

- [x] 4.1 Agregar a `ROLES_INICIALES` los permisos de `Profesor` (`plan:crear`, `alumno:consultar`, `ejercicio:consultar`, `objetivo-plan:consultar`) y reconciliar roles existentes con `ReplaceRolPermisosUseCase` usando la unión; verificar con una prueba de integración que el seed es idempotente, que asigna los permisos faltantes y que no quita los existentes. Evidencia: `test/integration/seeder.spec.ts` en verde; `ReplaceRolPermisosUseCase` omite la auditoría de edición cuando no hay actor para no violar la coherencia de la base.
- [x] 4.2 Verificar que los permisos efectivos del `Profesor` habilitan las tres rutas de este cambio y que un `Alumno` recibe `403` al intentar el alta. La lectura de plan y su permiso pertenecen a `consult-plan` (HU 3). Evidencia: `../../../test/integration/planes.spec.ts` (`201` con `plan:crear`, `403 SIN_PERMISO` con rol `Alumno`).

## 5. Integración y verificación

- [x] 5.1 Registrar `PlanesModule` en `AppModule` y `ObjetivosPlanModule` en `CatalogoModule`, actualizar la documentación de Swagger y ejecutar `yarn typecheck`, `yarn lint` y `yarn check:docs`. Evidencia: módulos registrados, Swagger en los controllers; `yarn typecheck`, `yarn lint` y `yarn check:docs` en verde.
- [x] 5.2 Ejecutar `yarn test`, `yarn test:e2e` y `openspec validate register-plan --strict`; registrar la evidencia por escenario y confirmar que cada regla implementada tiene al menos un test `[RN-nn]` que pasa. Evidencia: 559 tests, 96 e2e y validación estricta en verde; el `201` afirma `fechaRegistro` además de número, fechas y profesor.

## Workflow follow-up

- La copia de plan es un flujo del cliente sobre la lectura de HU 3 (`consult-plan`); no se implementa en este cambio.
- Revisar el diff completo y crear la rama `feature/register-plan` desde `develop` antes de commitear, si todavía no existe.
- Commits por unidad de trabajo con `Refs: openspec/changes/register-plan`.
- Archivar el cambio después de la aprobación y la verificación del usuario.
