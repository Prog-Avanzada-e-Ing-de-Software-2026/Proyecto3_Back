# Design: Consultar alumnos sin plan o plan por terminar (HU 5 — backend)

## Contexto

Implementa el backend de la HU 5: `GET /api/planes/seguimiento?dias=N`, lectura sin paginación que lista los alumnos activos asignados al profesor autenticado sin plan vigente (`sin_plan`) o cuyo plan vigente termina en N días (`por_terminar`). Reutiliza el módulo `planes`, `fechaHoyArgentina()`, `FindProfesorActivoByUsuarioIdUseCase` y el permiso existente `plan:consultar`. El frontend es un cambio separado en otro repositorio (§Frontera).

## Decisiones

| Decisión | Elección | Alternativa descartada | Justificación |
|---|---|---|---|
| Orden de ruta | `@Get('seguimiento')` declarado **antes** de `@Get(':planId')` en `PlanesController` | Prefijar `vigente/` para evitar colisión | `seguimiento` (1 segmento) colisiona con `:planId` (1 segmento) y NestJS resuelve por orden de registro; `vigente/:alumnoId` no colisiona (2 segmentos). Un e2e lo demuestra. |
| Caso de uso vs Query Object | Caso de uso fino `ListAlumnosSeguimientoUseCase` + puerto de lectura; sin Query Object formal | Query Object con `execute()` | La consulta es compleja pero la regla (RN-08/09/40) es de dominio; el Query Object no aporta sobre caso de uso + puerto (§5.8). |
| Ubicación de RN-40 | Función pura `inicioSemanaProxima` en `domain/services/` | Aritmética de fecha en SQL | La semana lunes–domingo es regla de dominio (RN-40), no de SQL (§5.8.2). |
| Contrato del puerto | `IAlumnosSeguimientoReader.buscar(profesorId, hoy)` | `execute(profesorId, fechaLimite)` (borrador del proposal) | El reader solo necesita `hoy` para hallar el plan vigente y el próximo futuro; la ventana `fechaLimite` y la semana próxima se resuelven en dominio tras la proyección. |
| Implementación MikroORM | `MikroOrmAlumnosSeguimientoReader` en `infrastructure/queries/`, QueryBuilder sobre `EntityRepository<Plan>` | `MikroOrmModule.forFeature([Alumno])` en `PlanesModule` | Cada módulo registra solo sus entidades (`forFeature([Plan])`); el reader usa el `EntityManager` compartido para construir QueryBuilder de `Alumno` y `Plan` con metadata global. |
| Resolución del actor | `FindProfesorActivoByUsuarioIdUseCase` (solo profesor); `PROFESOR_NO_ACTIVO` → 403 | `ResolveActorPerfilHelper` | La operación es exclusiva de profesor (RN-35); un alumno no tiene alumnos asignados. |
| Forma del resultado | `{ items: [{ alumno: { id, nombre }, estado, fechaFin }] }` sin paginación | `Page<T>` | La HU 5 no exige paginación y el volumen por profesor es acotado. |

## RN-40: semana próxima (lunes–domingo)

Función pura `inicioSemanaProxima(fechaFin: string): { desde: string; hasta: string }` en `src/modules/planes/domain/services/semana-proxima.ts`, sin dependencias, testeable con fechas fijas:

```ts
const [a, m, d] = fechaFin.split('-').map(Number);
const f = new Date(Date.UTC(a, m - 1, d));
const lunes = (f.getUTCDay() + 6) % 7;   // 0 = lunes … 6 = domingo
f.setUTCDate(f.getUTCDate() - lunes + 7); // lunes de la semana siguiente
const desde = f.toISOString().slice(0, 10);
f.setUTCDate(f.getUTCDate() + 6);         // domingo
const hasta = f.toISOString().slice(0, 10);
```

Edge cases: plan que termina **domingo** → el lunes siguiente es el día inmediato; **sábado** → 2 días después; **lunes** → 7 días. `Date.UTC` + `setUTCDate` resuelven cambio de mes y de año (31-dic → 4-ene). La comparación `desde <= fechaInicio <= hasta` por string ISO-8601 es válida.

El caso de uso invoca la función por cada alumno `por_terminar` y lo descarta si su próximo plan inicia dentro del rango. El reader **no** calcula la semana: entrega `fechaInicioSiguientePlan` y el dominio decide.

## Forma de la consulta (sin N+1)

Dos consultas acotadas, ambas filtradas por `profesorId`:

1. **Alumnos + plan vigente** (LEFT JOIN): `FROM alumno a LEFT JOIN plan pv ON pv.alumno_id = a.id AND pv.deleted_at IS NULL AND pv.fecha_desde <= :hoy AND pv.fecha_hasta >= :hoy WHERE a.profesor_asignado_id = :profesorId AND a.activo = true AND a.deleted_at IS NULL ORDER BY a.nombre, a.id` → `{ alumnoId, alumnoNombre, fechaFinVigente }`.
2. **Próximo plan futuro** (GROUP BY): `SELECT alumno_id, MIN(fecha_desde) FROM plan WHERE deleted_at IS NULL AND fecha_desde > :hoy AND alumno_id IN (:ids) GROUP BY alumno_id` → `{ alumnoId, fechaInicioSiguientePlan }`.

Manejo de NULL: sin plan vigente → `fechaFinVigente = null` (LEFT JOIN) → `sin_plan`. Sin plan futuro → sin fila en (2) → `fechaInicioSiguientePlan = null` → sin exclusión RN-40. `MIN(fecha_desde) > hoy` equivale al plan inmediatamente posterior (no hay solapamientos, RN-09).

**Nota sobre la implementación QueryBuilder**: La primera consulta resuelve el plan vigente con un subquery escalar en la cláusula SELECT, en lugar de un LEFT JOIN con varias condiciones en el ON. El subquery usa nombres de columna literales que coinciden con la metadata de la entidad; MikroORM no los traduce en esa expresión, por eso la prueba de integración (`test/integration/alumnos-seguimiento.spec.ts`) actúa como guardia contra schema drift. El `order by fecha_hasta desc limit 1` garantiza orden determinista (S2).

## Archivos

| Archivo | Acción | Descripción |
|---|---|---|
| `presentation/dto/seguimiento-query.dto.ts` | Create | `dias?: number = 7`, `@Type(Number)`, `@IsInt`, `@Min(1)`, mensajes en español |
| `application/results/alumnos-seguimiento.result.ts` | Create | `AlumnosSeguimientoResult` y `ItemAlumnoSeguimiento` |
| `application/use-cases/alumnos-seguimiento.query.interface.ts` | Create | `IAlumnosSeguimientoReader` + fila cruda |
| `application/use-cases/list-alumnos-seguimiento.use-case.ts` | Create | Resuelve profesor, calcula `hoy`/`fechaLimite`, delega y clasifica |
| `domain/services/semana-proxima.ts` | Create | `inicioSemanaProxima` (RN-40) |
| `domain/services/clasificar-alumno-seguimiento.ts` | Create | `clasificarAlumnoSeguimiento(fila, fechaLimite)` → item o `null` |
| `infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.ts` | Create | QueryBuilder de las dos consultas |
| `planes.repository-tokens.ts` | Modify | Agrega `ALUMNOS_SEGUIMIENTO_READER` |
| `planes.module.ts` | Modify | Registra `ListAlumnosSeguimientoUseCase` y `{ provide: ALUMNOS_SEGUIMIENTO_READER, useClass: MikroOrmAlumnosSeguimientoReader }` |
| `presentation/planes.controller.ts` | Modify | `@Get('seguimiento')` + `@RequierePermiso(PLAN_CONSULTAR)` antes de `@Get(':planId')` |
| `presentation/swagger/alumnos-seguimiento.response.ts` | Create | Esquema OpenAPI de la respuesta |

## Módulos / entidades / migraciones

Afecta solo `planes.module.ts`. **Sin migración**: se lee `alumno` y `plan` existentes; `alumno_profesor_asignado_index` y `plan_alumno_id_index` ya cubren el filtro y el join. Sin entidades ni cambios de esquema.

## Estrategia de pruebas

| Capa | Qué probar | Enfoque |
|---|---|---|
| Dominio | `inicioSemanaProxima` (domingo/sábado/lunes, cambio de mes/año); `clasificarAlumnoSeguimiento` (sin_plan, por_terminar, fuera de rango, excluido RN-40) | Unitarias puras, fechas fijas |
| Aplicación | `ListAlumnosSeguimientoUseCase` con doble del puerto: profesor inactivo → 403, vacío → `{ items: [] }`, clasificación correcta | Unitarias con doble de `IAlumnosSeguimientoReader` y `FindProfesorActivoByUsuarioIdUseCase` |
| Persistencia | Reader contra PostgreSQL 18 (Testcontainers): excluye dados de baja y no asignados, LEFT JOIN clasifica, `MIN(fecha_desde)` y semana próxima | Integración real |
| HTTP | `200` con estructura; `401` sin sesión; `403` sin permiso; `400` con `dias=0`/`-1`; `/seguimiento` no capturado por `:planId` | e2e en `test/planes.e2e-spec.ts` |

## Threat matrix

`N/A` — el cambio no toca routing, shell, subprocesos, automatización VCS/PR, clasificación de ejecutables ni integración de procesos; es un endpoint HTTP de solo lectura.

## Riesgos y rollback

| Riesgo | Mitigación | Rollback |
|---|---|---|
| `seguimiento` capturado por `:planId` | Declarar antes + e2e de orden de ruta | Revertir commit del endpoint |
| Semana próxima mal calculada | Función pura con casos límite | Revertir helper; sin migración que revertir |
| Regresión del listado existente | No se tocan `@Get()` ni `@Get('vigente/:alumnoId')` | Revertir |

## Frontera con el frontend

La página, el hook y el método `getSeguimiento` son un cambio OpenSpec separado en el repositorio frontend; este `design.md` solo cubre el backend. No se agregan tests unitarios de UI (convención del equipo: la UI se verifica manualmente).

## Open Questions

Ninguna.
