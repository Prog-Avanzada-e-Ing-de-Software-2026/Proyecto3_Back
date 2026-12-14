```yaml
schema: gentle-ai.verify-result/v1
evidence_revision: sha256:97175cc822897609e41fc5ee5266ebe8c4dc742efd34b2236c5c42c5d78907d5
verdict: pass_with_warnings
blockers: 0
critical_findings: 0
requirements: 7/7
scenarios: 13/13
test_command: npx --yes node@24 node_modules/vitest/vitest.mjs run src/modules/planes/domain/services src/modules/planes/application src/modules/planes/presentation/dto test/integration/alumnos-seguimiento.spec.ts
test_exit_code: 0
test_output_hash: sha256:31728cddeafa0d09907fe3db2148aca8269d2c8bbdb8bcb5d4df2aa46e82a879
build_command: corepack yarn typecheck && corepack yarn lint
build_exit_code: 0
build_output_hash: sha256:4dc520b298d2f42c7572d7ef0b2ac9fb9f0061d73e75f38bde6919009625f7c9
```

## Verification Report

**Change**: `consult-alumnos-seguimiento` (HU 5 — backend)
**Rama**: `feature/consult-alumnos-seguimiento`
**Alcance verificado**: backend (`GET /api/planes/seguimiento`). El frontend es un cambio OpenSpec separado en otro repositorio (`design.md:89-91`); este repositorio no contiene frontend.
**Modo**: Standard (Strict TDD inactivo: no hay runner ni `strict_tdd: true` en `openspec/config.yaml` ni en el proyecto).
**Fecha**: 2026-12-07
**Store de artefactos**: openspec → `openspec/changes/consult-alumnos-seguimiento/verify-report.md`
**Verificación**: segunda pasada (re-verificación) sobre el commit de corrección de la fase apply.

### Resumen

Re-verificación de `consult-alumnos-seguimiento` después de la corrección de los hallazgos W1–W4 de la verificación anterior. Los cuatro están **cerrados** con evidencia `archivo:línea` y ejecución en runtime: W1 (dirección de dependencias `domain → application` invertida), W2 (SQL crudo en el reader), W3 (hueco de cobertura e2e de `sin_plan` y de profesor inactivo) y W4 (RN-12 declarado sin test etiquetado, que rompía el gate de CI). Los 7 requisitos y los 13 escenarios de `specs/planes/spec.md` siguen conformes, con typecheck, lint, suite unitaria+integración, e2e, `openspec validate --strict` y el gate de `scripts/check-rules.mjs` en verde y sin regresiones. Queda **1 WARNING nuevo** (la justificación técnica de la limitación documentada en `design.md:46` es falsa para MikroORM 7.2.5) y 6 SUGGESTION.

### Estado de los hallazgos de la verificación anterior

| # | Hallazgo anterior | Estado | Evidencia de la corrección |
|---|---|---|---|
| W1 | `domain/` importaba tipos de `application/` | ✅ **CERRADO** | `src/modules/planes/domain/services/clasificar-alumno-seguimiento.ts:1-5` importa solo `./seguimiento.types.js` y `./semana-proxima.js` (ambos en `domain/services/`). Los tipos viven en `src/modules/planes/domain/services/seguimiento.types.ts:6-9` (`EntradaClasificacionSeguimiento`), `:11` (`EstadoSeguimientoDominio`) y `:13-16` (`ResultadoClasificacionSeguimiento`). El mapeo application↔domain está en `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.ts:48-54` (fila de aplicación → entrada de dominio) y `:55-61` (resultado de dominio → `ItemAlumnoSeguimiento` de aplicación). Barrido de todos los imports de `src/modules/planes/domain/**`: **cero** imports desde `application/` (solo `common/domain`, dominio de otros módulos y dominio propio) → se restablece la dirección `presentation → application → domain` de `AGENTS.md` §5.4. |
| W2 | El reader usaba SQL crudo (`conn.execute`) en lugar del QueryBuilder prescrito | ✅ **CERRADO como riesgo** (baja a SUGGESTION) | `src/modules/planes/infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.ts:40-56` (consulta 1) y `:63-70` (consulta 2) construyen el QueryBuilder de MikroORM con entidades y propiedades: `createQueryBuilder(Alumno, 'a')` (`:41`), `select(['a.id', 'a.nombre'])` (`:42`), `where({ 'a.profesorAsignado': profesorId })` (`:52`), `andWhere({ 'a.activo': true })` (`:53`), `andWhere({ 'a.deletedAt': null })` (`:54`), `orderBy` (`:55`); consulta 2: `createQueryBuilder(Plan, 'p')` (`:64`), `where({ 'p.deletedAt': null })` (`:66`), `andWhere({ 'p.fechaDesde': { $gt: hoy } })` (`:67`), `andWhere({ 'p.alumno': { $in: ids } })` (`:68`), `groupBy('p.alumno')` (`:69`). Los fragmentos crudos restantes son el subquery escalar (`:44-50`) y dos literales de columna en el `select` agregado de la consulta 2 (`:65`). El subquery **sí** está documentado con una limitación concreta en `design.md:46`, que además designa a `test/integration/alumnos-seguimiento.spec.ts` como guardia contra schema drift; el test de integración (5/5) lo cubre. Ver W5: la razón declarada en `design.md:46` no es certaina. |
| W3 | Hueco de cobertura e2e: `sin_plan` nunca afirmado por HTTP y 403 de profesor inactivo probado solo en aplicación | ✅ **CERRADO** | `test/planes.e2e-spec.ts:868-884` — `[RN-08] responde 200 con un item sin_plan cuando el alumno no tiene plan vigente` afirma por HTTP el ítem `sin_plan` con `fechaFin` `null` (`:878-883`), sin insertar plan. `test/planes.e2e-spec.ts:886-895` — `[RN-34] responde 403 cuando el profesor está dado de baja` afirma `403` con `code: 'PROFESOR_NO_ACTIVO'` (`:894`); la semilla crea ese profesor con `activo = false` y `deletedAt` informado (`test/planes.e2e-spec.ts:55`, `:189-192`). La suite e2e de planes pasó de 42 a 44 pruebas. |
| W4 | RN-12 declarado sin ningún test etiquetado (gate de CI roto) | ✅ **CERRADO** | RN-12 eliminado de los cuatro artefactos: `proposal.md:73` (queda `RN-35`), `specs/planes/spec.md:77` (queda `RN-34 y RN-35`), `design.md:16` (queda `RN-35`) y `tasks.md:28` (queda `RN-34/35`); RN-11 también salió de `design.md:16`. Búsqueda en los cuatro artefactos: ninguna coincidencia de `RN-12`/`RN-11`. Reglas declaradas hoy = RN-08, RN-09, RN-26, RN-34, RN-35, RN-40, y las seis tienen test etiquetado **unitario o de integración** que pasa: RN-40 `src/modules/planes/domain/services/semana-proxima.spec.ts:5,12,19,26,33,40`; RN-08 `src/modules/planes/domain/services/clasificar-alumno-seguimiento.spec.ts:16,24,32,62` y `test/integration/alumnos-seguimiento.spec.ts:205,217`; RN-09 `test/integration/alumnos-seguimiento.spec.ts:230`; RN-26 y RN-35 `test/integration/alumnos-seguimiento.spec.ts:193`; RN-34 `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.spec.ts:28`. Gate ejecutado con el reporte JSON que produce el propio CI (`.github/workflows/ci.yml:41-52`): `node scripts/check-rules.mjs --require RN-08,RN-09,RN-26,RN-34,RN-35,RN-40` → **exit 0**, `Gate de reglas: OK` (los tags e2e no son necesario: el reporte del CI sale de `vitest.config.ts`, que excluye `*.e2e-spec.ts`). |

### Completitud

| Métrica | Valor |
|---|---|
| Tareas totales (`tasks.md`) | 11 |
| Tareas completas (`[x]`) | 11 |
| Tareas incompletas | 0 |
| Requisitos en `specs/planes/spec.md` (`### Requirement:`) | 7 |
| Escenarios en `specs/planes/spec.md` (`#### Scenario:`) | 13 |

### Build & Tests Execution

**Build**: ✅ Passed

```text
corepack yarn typecheck && corepack yarn lint
typecheck → exit 0 (tsc --noEmit, sin salida)
lint      → exit 0 (oxlint --type-aware src/ test/)
            Found 10 warnings and 0 errors. Finished in 1.2s on 359 files with 116 rules using 12 threads.
build_output_hash = sha256:4dc520b298d2f42c7572d7ef0b2ac9fb9f0061d73e75f38bde6919009625f7c9
```

Los 10 warnings de lint son `typescript(unbound-method)` / `typescript(require-array-sort-compare)`. 2 de los 10 provienen del cambio (`src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.spec.ts:43` y `:72`); los otros 8 son preexistentes. Ninguno es error y `yarn lint` sale con 0.

**Tests**: ✅ 59 passed / ❌ 0 failed / ⚠️ 0 skipped

```text
npx --yes node@24 node_modules/vitest/vitest.mjs run src/modules/planes/domain/services src/modules/planes/application src/modules/planes/presentation/dto test/integration/alumnos-seguimiento.spec.ts
→ Test Files  11 passed (11)
→ Tests       59 passed (59)
→ exit 0
test_output_hash = sha256:31728cddeafa0d09907fe3db2148aca8269d2c8bbdb8bcb5d4df2aa46e82a879
```

**E2E**: ✅ 44 passed

```text
npx --yes node@24 node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts test/planes.spec.ts
→ Test Files  1 passed (1)
→ Tests       44 passed (44)   (antes de la corrección: 42 → +2 pruebas de W3)
→ exit 0
```

**Regresión (suite completa)**: ✅ sin regresiones

```text
npx --yes node@24 node_modules/vitest/vitest.mjs run
→ Test Files  93 passed (93) | Tests 727 passed (727) | exit 0 (227.78s)

npx --yes node@24 node_modules/vitest/vitest.mjs run --config ./vitest.config.e2e.ts
→ Test Files  6 passed (6) | Tests 105 passed (105) | exit 0 (25.14s)
```

Los conteos de la suite unitaria+integración son idénticos a los de la verificación anterior (93/727); el e2e global subió de 103 a 105 por las dos pruebas nuevas de W3.

**Gate de reglas de negocio**: ✅ OK

```text
VITEST_RESULTS=<reporte JSON de la suite unitaria+integración>
node scripts/check-rules.mjs --require RN-08,RN-09,RN-26,RN-34,RN-35,RN-40
→ Reglas documentadas: 39
→ Exportadas por Vitest: 727
→ Cubiertas por un test que pasa: 24/39 (61.5%)
→ Requeridas por este cambio: RN-08, RN-09, RN-26, RN-34, RN-35, RN-40
→ Gate de reglas: OK
→ exit 0
```

RN-12 sigue sin test etiquetado en el repositorio, pero es un hueco **preexistente** y ajeno a este cambio: la regla es "Solo el profesor asignado al alumno puede crear, modificar o eliminar su plan" (`docs/dominio/Reglas de negocio.md:39`), y la HU 5 es una lectura. Al dejar de declararse, ya no rompe el gate.

**OpenSpec**: ✅ `npx --yes @fission-ai/openspec@2.3.0 validate consult-alumnos-seguimiento --strict` → `Change 'consult-alumnos-seguimiento' is valid`, exit 0.

**Cobertura**: ➖ No disponible — no se ejecutó `yarn test:cov`; el comando no fue solicitado y no es requisito del spec. La cobertura por capa se evaluó por presencia de prueba coberturante, no por porcentaje.

**Infraestructura**: Docker 28.0.1 disponible → Testcontainers PostgreSQL 18 operative en las suites de integración y e2e. Node local 22.14.0 (insuficiente para undici/Testcontainers); todas las suites se ejecutaron con `npx --yes node@24` (Node 24.23.0).

### Matriz de cumplimiento del spec

| Requisito | Escenario | Pruebas que lo demuestran | Resultado |
|---|---|---|---|
| R1 Listar alumnos sin plan o plan por terminar | Alumno sin plan vigente | `src/modules/planes/domain/services/clasificar-alumno-seguimiento.spec.ts:16-22` (`[RN-08]` sin plan vigente → `sin_plan` con `fechaFin` null, aunque tenga plan futuro) · `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.spec.ts:78-106` · **nuevo**: `test/planes.e2e-spec.ts:868-884` (200 + ítem `sin_plan` + `fechaFin` null por HTTP) | ✅ COMPLIANT |
| R1 | Alumno con plan vigente por terminar | `clasificar-alumno-seguimiento.spec.ts:24-30` · `list-alumnos-seguimiento.use-case.spec.ts:78-106` · `test/planes.e2e-spec.ts:847-866` (200 + `por_terminar` + `fechaFin` = `hoy+4`) | ✅ COMPLIANT |
| R1 | Alumno con plan vigente fuera de rango | `clasificar-alumno-seguimiento.spec.ts:32-38` · `list-alumnos-seguimiento.use-case.spec.ts:131-151` · `test/planes.e2e-spec.ts:897-909` (plan a 30 días → `{items:[]}`) | ✅ COMPLIANT |
| R2 Validar el parámetro de días | Días por defecto | `src/modules/planes/presentation/dto/seguimiento-query.dto.spec.ts:27-29` (`{}` → `{dias:7}`) · corroborado por e2e `test/planes.e2e-spec.ts:847-866` (la ventana por defecto incluye `hoy+4`) y `:897-909` (excluye `hoy+28`) | ✅ COMPLIANT |
| R2 | Días inválidos | `seguimiento-query.dto.spec.ts:39-53` (0 y -1 rechazados, mensaje en español) · `seguimiento-query.dto.spec.ts:55-63` (no entero) · `test/planes.e2e-spec.ts:911-923` (400 + 400) | ✅ COMPLIANT |
| R3 Excluir alumnos con plan posterior en la semana próxima | Plan posterior en la semana próxima | `src/modules/planes/domain/services/semana-proxima.spec.ts:5-45` (lunes/domingo/sábado/miércoles/cambio de mes y de año) · `clasificar-alumno-seguimiento.spec.ts:40-49` · `list-alumnos-seguimiento.use-case.spec.ts:108-129` | ✅ COMPLIANT |
| R3 | Sin plan posterior en la semana próxima | `clasificar-alumno-seguimiento.spec.ts:51-60` (plan posterior `2026-03-20` fuera de `2026-03-09..2026-03-15` → `por_terminar`) · `list-alumnos-seguimiento.use-case.spec.ts:78-106` (`fechaInicioSiguientePlan: null` → `por_terminar`) | ✅ COMPLIANT |
| R4 Restringir el listado a alumnos activos asignados | Alumno dado de baja | `test/integration/alumnos-seguimiento.spec.ts:193-203` (`[RN-26][RN-35]`, `alumnoBajaId` ausente) | ✅ COMPLIANT |
| R4 | Alumno no asignado | `test/integration/alumnos-seguimiento.spec.ts:193-203` (`alumnoAjenoId`, asignado a otro profesor, ausente) · filtro `a.profesor_asignado_id = ?` en `src/modules/planes/infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.ts:52` | ✅ COMPLIANT |
| R5 Autorizar la consulta de seguimiento | Sin sesión | `test/planes.e2e-spec.ts:925-931` (401) · `src/modules/auth/presentation/auth.guard.ts:42-47` | ✅ COMPLIANT |
| R5 | Sesión válida sin acceso | `test/planes.e2e-spec.ts:933-942` (403 + `code: SIN_PERMISO`) · **nuevo**: `test/planes.e2e-spec.ts:886-895` (403 + `code: PROFESOR_NO_ACTIVO`) · `src/modules/planes/application/use-cases/list-alumnos-seguimiento.use-case.spec.ts:28-44` (`PROFESOR_NO_ACTIVO`, categoría `prohibido` → 403 en `src/common/presentation/global-exception.filter.ts:15`) | ✅ COMPLIANT |
| R6 Informar cuando no hay alumnos | Listado vacío | `list-alumnos-seguimiento.use-case.spec.ts:46-60` · `test/planes.e2e-spec.ts:897-909` (`toEqual({ items: [] })`) | ✅ COMPLIANT |
| R7 Resolver la ruta de seguimiento antes que el detalle | Seguimiento no capturado como identificador | `test/planes.e2e-spec.ts:944-953` (200 con `items`) · estático: `src/modules/planes/presentation/planes.controller.ts:114` (`@Get('seguimiento')`) declarado antes de `:134` (`@Get(':planId')`) | ✅ COMPLIANT |

**Resumen de cumplimiento**: 13/13 escenarios conformes, 7/7 requisitos conformes.

### Comprobaciones adicionales

| # | Comprobación | Evidencia | Resultado |
|---|---|---|---|
| 1 | Contrato exacto `GET /api/planes/seguimiento?dias=N` → 200 con `{items:[{alumno:{id,nombre},estado,fechaFin}]}` | `src/modules/planes/application/results/alumnos-seguimiento.result.ts` · e2e `test/planes.e2e-spec.ts:854-865` · OpenAPI generado (ver abajo) | ✅ |
| 1 | `sin_plan` sin plan vigente (aunque exista plan futuro) con `fechaFin: null` | `clasificar-alumno-seguimiento.spec.ts:16-22` · `clasificar-alumno-seguimiento.ts:18-20` · **HTTP**: `test/planes.e2e-spec.ts:868-884` | ✅ |
| 1 | `por_terminar` con plan vigente que termina dentro de N días, con `fechaFin` | `clasificar-alumno-seguimiento.ts:36-40` · e2e `test/planes.e2e-spec.ts:855-865` | ✅ |
| 2 | `dias` por defecto 7 | `src/modules/planes/presentation/dto/seguimiento-query.dto.ts:5,17` · `seguimiento-query.dto.spec.ts:27-29` | ✅ |
| 2 | `dias=0` / negativo → 400 | `seguimiento-query.dto.ts:16` (`@Min(1)`) · `seguimiento-query.dto.spec.ts:39-53` · e2e `test/planes.e2e-spec.ts:911-923` | ✅ |
| 3 | RN-40: plan futuro en la semana lunes-domingo siguiente excluye; plan posterior más lejano no excluye | `src/modules/planes/domain/services/semana-proxima.ts:10-16` + `semana-proxima.spec.ts:5-45` · `clasificar-alumno-seguimiento.ts:26-34` + `clasificar-alumno-seguimiento.spec.ts:40-60` | ✅ |
| 4 | Solo alumnos activos asignados; dados de baja y de otros profesores excluidos | `mikro-orm-alumnos-seguimiento.reader.ts:52-54` (`a.profesorAsignado`, `a.activo`, `a.deletedAt`) y `:66` (`p.deletedAt`) · `test/integration/alumnos-seguimiento.spec.ts:193-203` | ✅ |
| 5 | 401 sin sesión | `test/planes.e2e-spec.ts:925-931` | ✅ |
| 5 | 403 sin `plan:consultar` / sin profesor activo | `test/planes.e2e-spec.ts:933-942` y `:886-895` · `list-alumnos-seguimiento.use-case.spec.ts:28-44` · `planes.controller.ts:115` (`@RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)`) | ✅ |
| 6 | Respuesta vacía `{ items: [] }` | `test/planes.e2e-spec.ts:908` (`toEqual`) · `list-alumnos-seguimiento.use-case.spec.ts:46-60` | ✅ |
| 7 | `/api/planes/seguimiento` no capturado por `:planId` | `planes.controller.ts:114` vs `:134` · `test/planes.e2e-spec.ts:944-953` | ✅ |
| 8 | Sin paginación | `alumnos-seguimiento.result.ts` (solo `items`) · `seguimiento-query.dto.ts` (sin `page`/`limit`) · e2e `test/planes.e2e-spec.ts:908` (`toEqual` exacto del sobre) | ✅ |
| 8 | Sin migración | `git status --short -- src/migrations` vacío; las migraciones no fueron tocadas | ✅ |
| 8 | Sin cambios de frontend | no existe directorio frontend en el repositorio; `git status` solo toca `src/modules/planes/**`, `../../../test/integration/planes.spec.ts` y los artefactos del cambio | ✅ |
| 9 | OpenAPI publicado (tarea 6.1) | Documento generado con la app real: `GET /api/planes/seguimiento` publica el parámetro `dias` (`minimum: 1`, `default: 7`, `type: number`) y las respuestas 200/400/401/403; `AlumnosSeguimientoResponse → items[] → {alumno:{id,nombre}, estado: enum[sin_plan,por_terminar], fechaFin: string/date nullable}` | ✅ |

### Correctness (evidencia estática)

| Requisito | Estado | Notas |
|---|---|---|
| R1 contrato y clasificación | ✅ Implementado | `clasificar-alumno-seguimiento.ts:16-40`; el cortocircuito `sin_plan` (`:18-20`) ocurre antes de evaluar la ventana, que es lo que exige el criterio 1 de HU 5 |
| R2 validación de `dias` | ✅ Implementado | `seguimiento-query.dto.ts:13-17`; `@Type(() => Number)` + `@IsInt` + `@Min(1)` con mensajes en español |
| R3 RN-40 | ✅ Implementado | `semana-proxima.ts:10-16` (UTC, `setUTCDate`); comparación por string ISO-8601 en `clasificar-alumno-seguimiento.ts:29-30` |
| R4 filtros de autorización de datos | ✅ Implementado | `mikro-orm-alumnos-seguimiento.reader.ts:52-54` y `:66` (`deletedAt` explícito en el QueryBuilder) |
| R5 autorización | ✅ Implementado | `planes.controller.ts:115` + `auth.guard.ts:42-78` + `list-alumnos-seguimiento.use-case.ts:33-40` |
| R6 sobre vacío | ✅ Implementado | `list-alumnos-seguimiento.use-case.ts:46-64` |
| R7 orden de ruta | ✅ Implementado | `planes.controller.ts:114` antes de `:134` |
| Sin paginación / migración / frontend | ✅ | ver tabla anterior |
| Límites de capa (W1) | ✅ Restaurados | `domain/services/**` no importa `application/**`; el caso de uso traduce fila→dominio (`:48-54`) y dominio→resultado (`:55-61`) |
| Cableado de infraestructura | ✅ | `planes.repository-tokens.ts` (`ALUMNOS_SEGUIMIENTO_READER`) y `planes.module.ts:38,40` registran caso de uso y reader; `MikroOrmModule.forFeature([Plan])` en `:23` |

### Coherencia con el diseño

| Decisión de `design.md` | ¿Seguida? | Notas |
|---|---|---|
| `@Get('seguimiento')` antes de `@Get(':planId')` (`:11`) | ✅ Sí | `planes.controller.ts:114` / `:134` |
| Caso de uso fino + puerto de lectura, sin Query Object (`:12`) | ✅ Sí | `list-alumnos-seguimiento.use-case.ts` + `alumnos-seguimiento.query.interface.ts` |
| RN-40 como función pura en `domain/services/` (`:13`) | ✅ Sí | `semana-proxima.ts` |
| Contrato del puerto `buscar(profesorId, hoy)` (`:14`) | ✅ Sí | `alumnos-seguimiento.query.interface.ts:8-10` |
| Implementación MikroORM **con QueryBuilder** (`:15`, `:58`) | ✅ Sí | `mikro-orm-alumnos-seguimiento.reader.ts:41` y `:64` — QueryBuilder con entidades y propiedades |
| Actor = `FindProfesorActivoByUsuarioIdUseCase`; `PROFESOR_NO_ACTIVO` → 403 (`:16`) | ✅ Sí | `list-alumnos-seguimiento.use-case.ts:33-40` + `global-exception.filter.ts:15` |
| Resultado `{items:[...]}` sin paginación (`:17`) | ✅ Sí | `alumnos-seguimiento.result.ts` |
| Sin migración (`:66`) | ✅ Sí | `src/migrations` intacto |
| Token + wiring en `planes.module.ts` (`:59-60`) | ✅ Sí | `planes.repository-tokens.ts`, `planes.module.ts:38,40` |
| Nota sobre la implementación QueryBuilder (`:46`) | ⚠️ **Parcial** | Documenta la limitación y el guardián de integración (correcto), pero su razón técnica es falsa para la versión instalada — ver W5. Su referencia "(S2)" remite al S2 del informe de verificación anterior (el `order by fecha_hasta desc`), que ya está implementado |
| Tabla de archivos (`:50-62`) | ⚠️ **Desactualizada** | No incluye `domain/services/seguimiento.types.ts`, creado por la corrección de W1 — ver S7 |

### Issues Found

**CRITICAL**: Ninguno.

**WARNING**:

- **W5 — `design.md:46` justifica el SQL crudo con una limitación del ORM que la versión instalada no tiene, y afirma que el subquery "resueltos por MikroORM" cuando no es así.**
  La nota dice: *"La primera consulta usa un subquery escalar en la cláusula SELECT en lugar de un LEFT JOIN con condiciones múltiples en el ON, porque MikroORM QueryBuilder v7 no soporta agregar múltiples predicados al ON clause de un LEFT JOIN mediante la API de condition-object. El subquery usa nombres de columna que coinciden con la metadata de la entidad (resueltos por MikroORM)."*
  Ambas partes son inexactas para `@mikro-orm/core@7.2.5`:
  1. **La limitación no existe.** Con la misma API de condition-object, un `leftJoin` con cuatro predicados en el ON se genera sin SQL crudo: la sonda ejecutada sobre las entidades reales del proyecto produjo `left join "plan" as "pv" on "a"."id" = "pv"."alumno_id" and "pv"."deleted_at" is null and "pv"."fecha_desde" <= ? and "pv"."fecha_hasta" >= ?` — exactamente la condición que el subquery emula a mano. El soporte existe en el tipo `JoinCondition` (`node_modules/@mikro-orm/sql/query/QueryBuilder.d.ts:111-115`, con `$and`/`$or`/`$not`) y en el armado del ON (`node_modules/@mikro-orm/sql/query/QueryBuilderHelper.js:333-341`, `conditions.join(' and ')`).
  2. **El subquery no lo resuelve MikroORM.** Los identificadores del fragmento crudo son literales: el SQL renderizado por el reader es `(select pv.fecha_hasta from plan pv where pv.alumno_id = a.id and pv.deleted_at is null and pv.fecha_desde <= '2026-12-07' and pv.fecha_hasta >= '2026-12-07' order by pv.fecha_hasta desc limit 1)`. Coinciden con la metadata **por convención**, no por resolución: un renombre de columna los rompería y solo lo detectaría la prueba de integración.
  Impacto: **ninguno funcional** — 13/13 escenarios conformes, 5/5 pruebas de integración y 44/44 e2e en verde, y el guardián de schema drift existe. Es deuda documental: el artefacto normativo del cambio registra como límite del ORM lo que en realidad fue una decisión de implementación, y esa justificación falsa puede inducir a mantener SQL crudo donde la API lo resuelve. La corrección sugerida es de documentación (o de implementación, si se prefiere eliminar el SQL crudo): `design.md:46` debe describir la razón real, o el reader debe pasar a `leftJoin('a.planes', 'pv', { 'pv.deletedAt': null, 'pv.fechaDesde': { $lte: hoy }, 'pv.fechaHasta': { $gte: hoy } })`.

**SUGGESTION**:

- **S1** — Cerrar el resto del hueco de e2e que señalaba W3: sigue sin afirmarse por HTTP un caso de RN-40 (alumno con plan posterior en la semana próxima) y ninguna prueba del repositorio afirma el contrato OpenAPI de `/api/planes/seguimiento`. El repo ya tiene el patrón para afirmar el esquema OpenAPI en e2e (`test/roles-permisos.e2e-spec.ts:399-418`).
- **S2** — Documentar en `design.md:46` también los fragmentos crudos de la **segunda** consulta (`mikro-orm-alumnos-seguimiento.reader.ts:65`: `sql\`p.alumno_id\`` y `sql\`min(p.fecha_desde)\``); la nota actual solo menciona la primera. En v7 la agregación sobre una propiedad escalar no tiene helper de metadata (`em.min` no existe y `sql.ref('p.fechaDesde')` renderiza `"p"."fechaDesde"`, sin traducir a la columna), así que el literal es inevitable en la API actual: conviene registrarlo como limitación explícita y no como detalle silencioso.
- **S3** — Renombrar las pruebas de integración que aún dicen "LEFT JOIN" aunque el reader use un subquery escalar: `test/integration/alumnos-seguimiento.spec.ts:205` y `:217`. El mismo desajuste aparece en `design.md:41` y `tasks.md:22`, que describen el reader como "LEFT JOIN del vigente".
- **S4** — Actualizar la tabla de archivos de `design.md:50-62` y la tarea 1.2 de `tasks.md:8` para registrar `domain/services/seguimiento.types.ts`, creado por la corrección de W1 y ausente de los artefactos.
- **S5** — La aritmética de fechas sigue triplicada: `sumarDiasISO` (`list-alumnos-seguimiento.use-case.ts:14-19`), la aritmética UTC de `semana-proxima.ts:10-16` y los helpers de los archivos de prueba. Un helper único en `src/common/application/tiempo/` evitaría tres copias de la misma matemática de calendario.
- **S6** — `seguimiento-query.dto.ts` no declara un tope para `dias`; `?dias=100000000` se acepta. El spec solo exige `>= 1`, así que no es una violación, pero un `@Max` acota la ventana.
- **S7** — El OpenAPI declara el parámetro `dias` como `type: number` sin `format: integer`, aunque el DTO valida `@IsInt()`. Documentar `type: 'integer'` alinea el contrato publicado con la validación real (verificado en el documento generado: `{"minimum":1,"default":7,"type":"number"}`).
- **S8** — `test/planes.e2e-spec.ts:851` dice "termina en 5 días" mientras la aserción (`:865`) y el cálculo real dan `hoy+4`. Comentario desalineado, sin impacto.
- **S9** — Los comentarios de `seguimiento.types.ts:2-4` y del reader (`:12-20`, `:34-39`) están en inglés, mientras el resto del cambio y del repositorio documenta el código en español con el lenguaje ubicuo del dominio.

### Verdict

**PASS WITH WARNINGS**

Los 13 escenarios del spec tienen pruebas que pasan en runtime; typecheck, lint, suite unitaria+integración, e2e, `openspec validate --strict` y el gate de reglas de negocio están en verde, sin regresiones en la suite completa. Los cuatro hallazgos de la verificación anterior (W1–W4) están cerrados con evidencia `archivo:línea` y ejecución en runtime. Queda un WARNING documental: `design.md:46` registra una limitación de MikroORM que la versión instalada no tiene, y el subquery crudo no lo resuelve MikroORM como la nota afirma; el riesgo funcional es nulo, pero el artefacto normativo debería corregirlo antes de archivar.

### Anexo — método de captura de la evidencia

- `build_output_hash` y `test_output_hash` son el SHA-256 de la salida exacta de los comandos del sobre, capturada con `cmd.exe /c <comando>`, escribiendo stdout+stderr en un archivo UTF-8 sin BOM y hasheándolo con `Get-FileHash -Algorithm SHA256`.
- `evidence_revision` es el SHA-256 de la concatenación de los bytes de esas dos salidas (build + test), en ese orden.
- Comandos adicionales ejecutados con salida hasheada aparte: e2e focalizado (`e2e.txt`), suite completa unitaria+integración (`full-unit.txt`), suite e2e completa (`full-e2e.txt`), gate de reglas (`rules-gate.txt`), `openspec validate` (`openspec.txt`) y el documento OpenAPI generado (`openapi.txt`).
- Las sondas sobre el comportamiento de MikroORM 7.2.5 se ejecutaron desde un arnés temporal **fuera del repositorio** (`%TEMP%/opencode/verify-consult-alumnos-seguimiento/`), sin modificar el proyecto: levantan el ORM con la metadata real (`connect: false`) y renderizan el SQL de la consulta 1, de la consulta 2 y de un `leftJoin` equivalente con predicados múltiples en el ON.
- La verificación del esquema OpenAPI se hizo con un arnés temporal fuera del repositorio que levanta la aplicación Nest con los mismos módulos del e2e de planes, sobre Testcontainers PostgreSQL 18, y vuelca el documento generado.

### Key Learnings

1. MikroORM 7.2.5 sí admite varios predicados en el ON de un `leftJoin` con la API de condition-object: el ON se arma como `conditions.join(' and ')` y `JoinCondition` admite `$and`/`$or`/`$not`, así que el subquery escalar del reader era evitable.
2. Un fragmento `sql\`...\`` no resuelve nombres de propiedad a columnas: `sql.ref('p.fechaDesde')` renderiza literalmente `"p"."fechaDesde"`, y solo las rutas de relación (`sql.ref('p.alumno')` → `"p"."alumno_id"`) pasan por la metadata.
3. El gate de reglas de CI se reproduce localmente: `vitest run --reporter=json --outputFile=...` y después `node scripts/check-rules.mjs --require RN-xx,...` con `VITEST_RESULTS` apuntando a ese reporte; el config por defecto excluye `*.e2e-spec.ts`, así que los tags e2e nunca cuentan para el gate.
4. Un artefacto normativo que registra como "limitación del ORM" lo que en realidad fue una decisión de implementación induce a mantener deuda: la limitación hay que verificarla contra la versión instalada, no contra la memoria.
