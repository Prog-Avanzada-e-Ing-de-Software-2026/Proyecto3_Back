# Tasks: Consultar alumnos sin plan o plan por terminar (HU 5 — backend)

Cada tarea sigue RED → GREEN → REFACTOR: primero el test que falla, luego la implementación, luego el ajuste. Los tests verifican los efectos observables (respuesta, error, persistencia) por la interfaz pública y llevan tag `[RN-nn]`. La matriz de amenazas de `design.md` es `N/A`: no agrega tareas RED. Alcance: solo backend; el frontend es un cambio de OpenSpec separado en su repositorio.

## Phase 1: Dominio — reglas puras

- [x] 1.1 **Semana próxima (RN-40).** RED `src/modules/planes/domain/services/semana-proxima.spec.ts`: lunes→+7d, domingo→+1d, sábado→+2d, 31-dic→4-ene. GREEN `src/modules/planes/domain/services/semana-proxima.ts`: `inicioSemanaProxima(fechaFin)` pura, UTC, sin dependencias; devuelve `{desde,hasta}`. REFACTOR: sin `RN-nn` en comentarios (§4). → RN-40, HU 5 c3.
- [x] 1.2 **Clasificación.** RED `src/modules/planes/domain/services/clasificar-alumno-seguimiento.spec.ts`: `sin_plan` con plan futuro (`fechaFin` null); `por_terminar` con su fecha; vigente fuera de rango → `null`; excluido por plan posterior en la semana próxima. GREEN `src/modules/planes/domain/services/clasificar-alumno-seguimiento.ts`: `clasificarAlumnoSeguimiento(fila, fechaLimite)` → item o `null`. → RN-08/09/40, HU 5 c1-c3.

## Phase 2: Contratos de aplicación

- [x] 2.1 **DTO.** RED `src/modules/planes/presentation/dto/seguimiento-query.dto.spec.ts`: sin `dias` → 7; `"14"` → 14; `0` y `-1` → 400 en español. GREEN `src/modules/planes/presentation/dto/seguimiento-query.dto.ts`: `dias?: number = 7`, `@Type(Number)`, `@IsInt`, `@Min(1)`, `@IsOptional`, `message` en español. → HU 5 c2.
- [x] 2.2 **Resultado.** GREEN `src/modules/planes/application/results/alumnos-seguimiento.result.ts`: `AlumnosSeguimientoResult { items }` e `ItemAlumnoSeguimiento { alumno:{id,nombre}, estado:'sin_plan'|'por_terminar', fechaFin:string|null }`. Tipo puro; forma observable verificada en 5.3. → HU 5 c1,c5.
- [x] 2.3 **Puerto.** GREEN `src/modules/planes/application/use-cases/alumnos-seguimiento.query.interface.ts`: `IAlumnosSeguimientoReader.buscar(profesorId, hoy)`; fila `alumnoId, alumnoNombre, fechaFinVigente, fechaInicioSiguientePlan`. → §5.8, RN-08.

## Phase 3: Caso de uso

- [x] 3.1 **Orquestación.** RED `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.spec.ts` con dobles de `IAlumnosSeguimientoReader` y `FindProfesorActivoByUsuarioIdUseCase`: profesor inactivo → `PROFESOR_NO_ACTIVO`; vacío → `{items:[]}`; `sin_plan` y `por_terminar`; excluye plan posterior en la semana próxima y vigente fuera de `fechaLimite`; entrega `profesorId` y `hoy` al puerto. GREEN `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.ts`: profesor activo, `fechaHoyArgentina()`, `fechaLimite = hoy + dias`, clasifica con 1.2. → RN-08/09/34/35/40, HU 5 c1-c3,c6.

## Phase 4: Persistencia

- [x] 4.1 **Reader.** RED `test/integration/alumnos-seguimiento.spec.ts` (Testcontainers, PostgreSQL 18): excluye dados de baja y no asignados; `LEFT JOIN` deja `fechaFinVigente` null sin plan vigente y trae la fecha con plan vigente; `MIN(fecha_desde)` del próximo plan futuro; orden estable por nombre e id. GREEN `src/modules/planes/infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.ts`: dos consultas (`LEFT JOIN` del vigente + `GROUP BY`/`MIN` del futuro) con `deletedAt IS NULL` explícito, `activo = true`, `profesorAsignado = :profesorId`. → RN-08/09/26/34/35, HU 5 c1,c4.

## Phase 5: Cableado y HTTP

- [x] 5.1 **Token y módulo.** GREEN `src/modules/planes/planes.repository-tokens.ts` (`ALUMNOS_SEGUIMIENTO_READER`) y `src/modules/planes/planes.module.ts` (`ListAlumnosSeguimientoUseCase` + `{provide: ALUMNOS_SEGUIMIENTO_READER, useClass: MikroOrmAlumnosSeguimientoReader}`); arranque verificado en 5.3. → §5.2, §5.7.
- [x] 5.2 **Swagger.** GREEN `src/modules/planes/presentation/swagger/alumnos-seguimiento.response.ts`: `AlumnosSeguimientoResponse` con `items` y `AlumnoSeguimientoResponse`; contrastado en 6.1. → §5.2.
- [x] 5.3 **Ruta.** RED `../../../test/integration/planes.spec.ts` con `describe('GET /api/planes/seguimiento')`: 200 con `items` (`sin_plan` con `fechaFin` null, `por_terminar` con su fecha); 200 con `{items:[]}`; 400 con `dias=0` y `dias=-1`; 401 sin sesión; 403 sin `plan:consultar`; `seguimiento` no capturado por `:planId`. GREEN `src/modules/planes/presentation/planes.controller.ts`: `@Get('seguimiento')` **antes** de `@Get(':planId')`, `@RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)`, `@ApiOkResponse`, `@ApiSolicitudInvalida()`, 401/403. → HU 5 c1-c6, RN-34/35.

## Phase 6: Verificación final

- [x] 6.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate consult-alumnos-seguimiento --strict`; contrastar el esquema OpenAPI y la cobertura de `scripts/check-rules.mjs` (read-only) con los tags `[RN-nn]`.

## Review Workload Forecast

Chained PRs recommended: Yes
400-line budget risk: High
Estimated changed lines: 1140
Decision needed before apply: Yes
Chain strategy: pending

El volumen estimado —1.140 líneas: 350 de producción y 790 de tests— duplica el presupuesto de 400, así que el riesgo es alto y corresponde encadenar PRs. La producción son piezas nuevas y delimitadas (DTO, resultado, puerto, dos helpers puros, caso de uso, reader, Swagger) más tres retoques (token, módulo, controller), y el corte natural cae por capas: el dominio puro no depende de nada, los contratos y el caso de uso no tocan la base, el reader es el único bloque que exige PostgreSQL real y la capa HTTP solo cablea lo anterior. Los tests son el bloque más pesado —el seed de integración y el nuevo bloque e2e— y conviene aislarlos para que una regresión de datos no se mezcle con un cambio de contrato HTTP. La estrategia sigue pendiente: el equipo debe elegir entre PRs apilados a `main`, cadena sobre rama `feature/` o excepción de tamaño; hasta entonces no se aplica nada.

| Unidad | Objetivo | PR | Test focalizado | Arnés | Rollback |
|---|---|---|---|---|---|
| 1 | Reglas puras RN-40 y clasificación | PR 1 | `yarn test src/modules/planes/domain/services` | N/A: puras, sin base | Revertir 1.1-1.2: sin contrato publicado |
| 2 | Contratos y caso de uso | PR 2 | `yarn test src/modules/planes/application src/modules/planes/presentation/dto` | N/A: doble de puerto, sin base | Revertir 2.1-3.1: ruta no expuesta |
| 3 | Reader y wiring | PR 3 | `yarn test test/integration/alumnos-seguimiento.spec.ts` | Testcontainers PostgreSQL 18 | Revertir 4.1 y 5.1: ruta no expuesta |
| 4 | HTTP, Swagger y verificación | PR 4 | `yarn test:e2e test/planes.e2e-spec.ts` | `yarn test:e2e`, PostgreSQL 18 | Revertir 5.2-5.3: se retira el endpoint |
