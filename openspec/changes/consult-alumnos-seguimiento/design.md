# Design: Consultar alumnos sin plan o plan por terminar (HU 5 — backend)

## Contexto

Implementa el backend de la HU 5: `GET /api/planes/seguimiento?dias=N`, lectura sin paginación que lista los alumnos activos asignados al profesor autenticado sin plan vigente (`sin_plan`) o cuyo plan vigente termina en N días (`por_terminar`). Reutiliza el módulo `planes`, `fechaHoyArgentina()`, `FindProfesorActivoByUsuarioIdUseCase` y el permiso existente `plan:consultar`. El frontend es un cambio separado en otro repositorio (§Frontera).

## Decisiones

| Decisión | Elección | Alternativa descartada | Justificación |
|---|---|---|---|
| Orden de ruta | `@Get('seguimiento')` declarado **antes** de `@Get(':planId')` en `PlanesController` | Prefijar `vigente/` para evitar colisión | `seguimiento` (1 segmento) colisiona con `:planId` (1 segmento) y NestJS resuelve por orden de registro; `vigente/:alumnoId` no colisiona (2 segmentos). Un e2e lo demuestra. |
| Caso de uso vs Query Object | Caso de uso fino `ListAlumnosSeguimientoUseCase` + puerto de lectura; sin Query Object formal | Query Object con `execute()` | La consulta es compleja pero la regla (RN-08/09/40) es de dominio; el Query Object no aporta sobre caso de uso + puerto (§5.8). |
| Ubicación de RN-40 | Función pura `rangoSemanaProxima` en `domain/services/` | Aritmética de fecha en SQL | La semana lunes–domingo es regla de dominio (RN-40), no de SQL (§5.8.2). |
| Contrato del puerto | `IPlanRepository.buscarSeguimiento(profesorId, hoy)` | Un lector de seguimiento aparte | La consulta pertenece al agregado `Plan`; se reutiliza el puerto existente en vez de crear otro (§5.1, §5.8). |
| Implementación MikroORM | `MikroOrmPlanRepository.buscarSeguimiento`, QueryBuilder sobre el `EntityManager` compartido | `MikroOrmAlumnosSeguimientoReader` en `infrastructure/queries/` | Un solo repositorio por agregado; el QueryBuilder de `Alumno` se construye desde el mismo `EntityManager`, sin `forFeature` extra. |
| Proyección del item | Mapper `toItemAlumnoSeguimiento` en `application/mappers/` | Mapear dentro del caso de uso o del repositorio | §5.2: la proyección de la lectura vive en un mapper de aplicación. |
| Resolución del actor | `FindProfesorActivoByUsuarioIdUseCase` (solo profesor); `PROFESOR_NO_ACTIVO` → 403 | `ResolveActorPerfilHelper` | La operación es exclusiva de profesor (RN-35); un alumno no tiene alumnos asignados. |
| Forma del resultado | `{ items: [{ alumno: { id, nombre }, estado, fechaFin }] }` sin paginación | `Page<T>` | La HU 5 no exige paginación y el volumen por profesor es acotado. |

## RN-40: semana próxima (lunes–domingo)

Función pura `rangoSemanaProxima(fechaFin: string): { desde: string; hasta: string }` en `src/modules/planes/domain/services/semana-proxima.ts`, sin dependencias, testeable con fechas fijas. La aritmética de fechas ISO se comparte con `sumarDiasISO` en `domain/services/fecha-iso.ts`:

```ts
const [anio, mes, dia] = fechaFin.split('-').map(Number);
const fecha = new Date(Date.UTC(anio, mes - 1, dia));
const desplazamientoHastaLunes = (fecha.getUTCDay() + 6) % 7; // 0 = lunes … 6 = domingo
const desde = sumarDiasISO(fechaFin, 7 - desplazamientoHastaLunes); // lunes siguiente
const hasta = sumarDiasISO(desde, 6);                                // domingo
```

Edge cases: plan que termina **domingo** → el lunes siguiente es el día inmediato; **sábado** → 2 días después; **lunes** → 7 días. `Date.UTC` + `setUTCDate` resuelven cambio de mes y de año (31-dic → 4-ene). La comparación `desde <= fechaInicio <= hasta` por string ISO-8601 es válida.

El caso de uso invoca la función por cada alumno `por_terminar` y lo descarta si su próximo plan inicia dentro del rango. La implementación del repositorio **no** calcula la semana: entrega `fechaInicioSiguientePlan` y el dominio decide.

## Forma de la consulta (sin N+1)

Dos consultas acotadas, ambas filtradas por `profesorId`, resueltas dentro de `MikroOrmPlanRepository.buscarSeguimiento`:

1. **Alumnos + plan vigente** (LEFT JOIN): `FROM alumno a LEFT JOIN plan pv ON pv.alumno_id = a.id AND pv.deleted_at IS NULL AND pv.fecha_desde <= :hoy AND pv.fecha_hasta >= :hoy WHERE a.profesor_asignado_id = :profesorId AND a.activo = true AND a.deleted_at IS NULL ORDER BY a.nombre, a.id` → `{ alumnoId, alumnoNombre, fechaFinVigente }`.
2. **Próximo plan futuro** (GROUP BY): `SELECT alumno_id, MIN(fecha_desde) FROM plan WHERE deleted_at IS NULL AND fecha_desde > :hoy AND alumno_id IN (:ids) GROUP BY alumno_id` → `{ alumnoId, fechaInicioSiguientePlan }`.

Manejo de NULL: sin plan vigente → `fechaFinVigente = null` (LEFT JOIN) → `sin_plan`. Sin plan futuro → sin fila en (2) → `fechaInicioSiguientePlan = null` → sin exclusión RN-40. `MIN(fecha_desde) > hoy` equivale al plan inmediatamente posterior (no hay solapamientos, RN-09).

**Nota sobre la implementación QueryBuilder**: La primera consulta resuelve el plan vigente con un subquery escalar en la cláusula SELECT, en lugar de un LEFT JOIN con varias condiciones en el ON. El subquery usa nombres de columna literales que coinciden con la metadata de la entidad; MikroORM no los traduce en esa expresión. El `order by fecha_hasta desc limit 1` garantiza orden determinista (S2).

**Guardia contra schema drift (6.4.3):** `test/integration/alumnos-seguimiento.spec.ts` ejecuta el repositorio real contra PostgreSQL 18 y el esquema de las migraciones, cubriendo tanto el subquery escalar como la consulta del próximo plan con `MIN(fecha_desde)`. Si una tabla o columna literal cambia, la integración debe fallar antes de integrar el cambio. Evaluar metadatos de MikroORM para reducir esos literales solo es admisible si mantiene la eficiencia y esta guardia en verde; no se requiere un cambio de comportamiento.

## Archivos

| Archivo | Acción | Descripción |
|---|---|---|
| `presentation/dto/seguimiento-query.dto.ts` | Create | `dias?: number = 7`, `@Type(Number)`, `@IsInt`, `@Min(1)`, `@Max(365)`, Swagger con `maximum: 365`, mensajes en español |
| `application/results/alumnos-seguimiento.result.ts` | Create | `AlumnosSeguimientoResult` y `ItemAlumnoSeguimiento` |
| `domain/interfaces/alumnos-seguimiento.interface.ts` | Create | `FilaAlumnoSeguimiento` (fila cruda del puerto) |
| `domain/interfaces/clasificacion-seguimiento.interface.ts` | Create | Tipos de la clasificación de dominio |
| `application/use-cases/list-alumnos-seguimiento.use-case.ts` | Create | Resuelve profesor, calcula `hoy`/`fechaLimite`, delega en `IPlanRepository` y clasifica |
| `application/mappers/alumno-seguimiento.mapper.ts` | Create | `toItemAlumnoSeguimiento` proyecta la fila clasificada al item |
| `domain/services/semana-proxima.ts` | Create | `rangoSemanaProxima` (RN-40) |
| `domain/services/fecha-iso.ts` | Create | `sumarDiasISO`, aritmética de fechas ISO compartida |
| `domain/services/clasificar-alumno-seguimiento.ts` | Create | `clasificarAlumnoSeguimiento(fila, fechaLimite)` → resultado o `null` |
| `domain/interfaces/plan.repository.interface.ts` | Modify | Agrega `buscarSeguimiento(profesorId, hoy)` |
| `infrastructure/repositories/mikro-orm-plan.repository.ts` | Modify | Implementa las dos consultas de `buscarSeguimiento` |
| `planes.module.ts` | Modify | Registra `ListAlumnosSeguimientoUseCase`; el caso de uso usa `PLAN_REPOSITORY` |
| `presentation/planes.controller.ts` | Modify | `@Get('seguimiento')` + `@RequierePermiso(PLAN_CONSULTAR)` antes de `@Get(':planId')` |
| `presentation/swagger/alumnos-seguimiento.response.ts` | Create | Esquema OpenAPI de la respuesta |

## Módulos / entidades / migraciones

Afecta solo `planes.module.ts`. **Sin migración**: se lee `alumno` y `plan` existentes; `alumno_profesor_asignado_index` y `plan_alumno_id_index` ya cubren el filtro y el join. Sin entidades ni cambios de esquema.

## Estrategia de pruebas

| Capa | Qué probar | Enfoque |
|---|---|---|
| Dominio | `rangoSemanaProxima` (domingo/sábado/lunes, cambio de mes/año); `clasificarAlumnoSeguimiento` (sin_plan, por_terminar, fuera de rango, excluido RN-40) | Unitarias puras, fechas fijas |
| Aplicación | `ListAlumnosSeguimientoUseCase` con doble del puerto: profesor inactivo → 403, vacío → `{ items: [] }`, clasificación correcta | Unitarias con doble de `IPlanRepository` y `FindProfesorActivoByUsuarioIdUseCase` |
| Persistencia | `MikroOrmPlanRepository.buscarSeguimiento` contra PostgreSQL 18 (Testcontainers): excluye dados de baja y no asignados, LEFT JOIN clasifica, `MIN(fecha_desde)` y semana próxima | Integración real |
| HTTP | `200` con estructura; `401` sin sesión; `403` sin permiso; `400` con `dias=0`/`-1`/`366`; `/seguimiento` no capturado por `:planId` | e2e en `../../../test/integration/planes.spec.ts` |

## Threat matrix

`N/A` — el cambio no toca routing, shell, subprocesos, automatización VCS/PR, clasificación de ejecutables ni integración de procesos; es un endpoint HTTP de solo lectura.

## Riesgos y rollback

| Riesgo | Mitigación | Rollback |
|---|---|---|
| `seguimiento` capturado por `:planId` | Declarar antes + e2e de orden de ruta | Revertir commit del endpoint |
| Semana próxima mal calculada | Función pura con casos límite | Revertir helper; sin migración que revertir |
| Regresión del listado existente | No se tocan `@Get()` ni `@Get('vigente/:alumnoId')` | Revertir |

## Frontera con el frontend

La página, el hook y el método `getSeguimiento` son un cambio OpenSpec separado en el repositorio frontend; este `design.md` solo cubre el backend. No se agregan tests unitarios de UI (convención del equipo: la UI se verifica manualmente). El rango aceptado por ambos lados queda coordinado en `1..365` días, con 365 como máximo inclusivo.

## Open Questions

Ninguna.
