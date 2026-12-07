# Proposal: Consultar alumnos sin plan o plan por terminar

## Objetivo y contexto

El profesor necesita anticiparse a la finalización de los planes de sus alumnos para armar nuevos planes a tiempo y mantener la continuidad del entrenamiento. Actualmente no existe una vista que liste qué alumnos no tienen plan vigente o cuyo plan está próximo a finalizar, lo que obliga al profesor a consultar alumno por alumno.

Este cambio implementa la **HU 5 — Consultar alumnos sin plan o plan por terminar**, permitiendo al profesor ver en una sola pantalla los alumnos que necesitan atención inmediata para la planificación.

## Alcance

### In Scope

- **Backend**: endpoint `GET /api/planes/seguimiento?dias=N` que lista los alumnos activos asignados al profesor autenticado que no tienen plan vigente o cuyo plan vigente termina dentro de los próximos N días (7 por defecto).
- **Backend**: DTO de entrada con validación `@Min(1)` para el parámetro `dias`.
- **Backend**: caso de uso `ListAlumnosSeguimientoUseCase` con puerto de lectura `IAlumnosSeguimientoReader` e implementación MikroORM QueryBuilder en `infrastructure/queries/`.
- **Backend**: respuesta estructurada como `{ items: Array<{ alumno: { id: number, nombre: string }, estado: 'sin_plan' | 'por_terminar', fechaFin: string | null }> }` sin paginación.
- **Backend**: reutilización de `fechaHoyArgentina()`, `FindProfesorActivoByUsuarioIdUseCase` y permiso `NOMBRES_PERMISO.PLAN_CONSULTAR`.
- **Frontend**: método `getSeguimiento(dias: number)` en `planesService` (`src/features/planes/api/planes.service.ts`).
- **Frontend**: hook TanStack Query `useAlumnosSeguimiento` en `src/features/planes/hooks/`.
- **Frontend**: página `AlumnosSeguimientoPage` en `src/features/planes/pages/` con tabla, badges de estado, selector de N días y estado vacío.
- **Frontend**: integración con la ruta existente `/alumnos-sin-plan-o-por-vencer` del rol Profesor.
- **Tests backend**: unitarios del caso de uso con doble del puerto, integración de la consulta contra PostgreSQL real, e2e del endpoint.

### Out of Scope

- Paginación del listado (la HU 5 no la exige y el volumen esperado es bajo).
- Búsqueda por nombre del alumno (no especificada en la HU 5).
- Filtros adicionales por estado o fecha.
- Notificaciones automáticas o alertas push.
- Tests unitarios del frontend (el equipo no mantiene tests unitarios de UI; los criterios visuales se verifican manualmente).
- Modificación de la lógica de planes existentes (RN-08, RN-09).
- Nuevas reglas de negocio para alumnos inactivos (se excluyen por RN-34 y RN-26 existentes).

## Enfoque

### Backend

1. **Ruta y controlador**: declarar `@Get('seguimiento')` en `PlanesController` **antes** de `@Get(':planId')` para evitar conflicto de rutas. Proteger con `@RequierePermiso(NOMBRES_PERMISO.PLAN_CONSULTAR)`.
2. **DTO**: `SeguimientoQueryDto` con propiedad `dias` (number, default 7, `@Min(1)`, `@IsOptional()`).
3. **Caso de uso**: `ListAlumnosSeguimientoUseCase` recibe el DTO y el `actorId`. Resuelve el profesor activo con `FindProfesorActivoByUsuarioIdUseCase`, calcula la fecha límite (hoy + N días) y delega en el puerto de lectura.
4. **Puerto de lectura**: `IAlumnosSeguimientoReader` en `application/use-cases/alumnos-seguimiento.query.interface.ts` con método `execute(profesorId: number, fechaLimite: string)`.
5. **Implementación**: `MikroOrmAlumnosSeguimientoReader` en `infrastructure/queries/` usa QueryBuilder para:
   - Excluir alumnos dados de baja (`deletedAt IS NULL`).
   - Filtrar por `profesorId` asignado.
   - LEFT JOIN con planes para obtener el plan vigente (RN-08: `fechaInicio <= hoy AND fechaFin >= hoy`).
   - Clasificar cada alumno:
     - `sin_plan`: no tiene plan vigente (aunque exista un plan futuro).
     - `por_terminar`: tiene plan vigente y `fechaFin <= fechaLimite`, **y no existe** un plan posterior con `fechaInicio` en la semana próxima a la finalización (RN-40: semana lunes-domingo).
   - Proyectar `{ alumnoId, alumnoNombre, estado, fechaFin }`.
6. **Resultado**: `AlumnosSeguimientoResult` en `application/results/` con la estructura `{ items: Array<...> }`.

### Frontend

1. **Service**: agregar `getSeguimiento(dias: number): Promise<{ items: AlumnoSeguimiento[] }>` en `planesService`.
2. **Hook**: `useAlumnosSeguimiento(dias: number)` con TanStack Query, clave `['planes-seguimiento', { dias }]`.
3. **Página**: `AlumnosSeguimientoPage` con:
   - Selector de N días (input numérico, default 7).
   - Tabla con columnas: Nombre del alumno, Estado (badge: "Sin plan" / "Por terminar"), Fecha de fin (si aplica).
   - Estado vacío cuando `items.length === 0`.
   - Estados de carga y error.
4. **Ruta**: montar la página en `/alumnos-sin-plan-o-por-vencer` (ya existe en `navigation.ts`).

## Trazabilidad

| Comportamiento | HU 5 | RN afectadas |
|----------------|------|--------------|
| Listar alumnos sin plan vigente | Criterio 1 | RN-08 (estado del plan), RN-35 (visibilidad por asignación) |
| Listar alumnos con plan por terminar en N días | Criterio 2 | RN-08, RN-35, RN-40 (semana lunes-domingo) |
| Excluir alumnos con plan posterior en la semana próxima | Criterio 3 | RN-09 (planes futuros permitidos), RN-40 |
| Excluir alumnos dados de baja | Criterio 4 | RN-26 (solo alumnos activos), RN-34 (acceso de profesores activos) |
| Indicar estado y fecha de fin | Criterio 5 | RN-08 |
| Informar cuando no hay alumnos | Criterio 6 | — |
| Profesor solo ve alumnos asignados | — | RN-12 (autoridad sobre planes), RN-35 |
| Solo profesores activos acceden | — | RN-34 |

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Conflicto de ruta `GET /seguimiento` vs `GET /:planId` | Media | Alto | Declarar `@Get('seguimiento')` **antes** de `@Get(':planId')` en el controller. Verificar con prueba e2e que `/seguimiento` no es capturado por `:planId`. |
| Cálculo incorrecto de "semana próxima" (RN-40) | Media | Alto | Implementar helper `inicioSemanaProxima(fechaFin: string)` que calcule el lunes siguiente a `fechaFin` y verifique si existe un plan con `fechaInicio` en ese rango [lunes, domingo]. Cubrir con pruebas unitarias y de integración. |
| Rendimiento de la consulta con muchos alumnos y planes | Baja | Medio | La consulta filtra por `profesorId` (volumen acotado) y usa índices en `alumnoId`, `fechaInicio`, `fechaFin`. Si el rendimiento degrada, evaluar índice compuesto. |
| Frontend: selector de N días permite valores inválidos | Baja | Bajo | Validación en el schema Zod (`z.number().int().min(1)`) y en el backend (`@Min(1)`). |

## Estrategia de pruebas

### Backend

**Unitarias (caso de uso)**:
- Doble del puerto `IAlumnosSeguimientoReader`.
- Escenarios:
  - Profesor activo con alumnos en ambas categorías (`sin_plan`, `por_terminar`).
  - Profesor activo sin alumnos en esas condiciones → `{ items: [] }`.
  - Profesor dado de baja → rechaza (RN-34).
  - Alumno con plan futuro pero sin plan vigente → clasificado como `sin_plan`.
  - Alumno con plan por terminar y plan posterior en la semana próxima → excluido.
  - Alumno con plan por terminar sin plan posterior → incluido como `por_terminar`.

**Integración (consulta contra PostgreSQL real)**:
- Testcontainers con PostgreSQL 18.
- Escenarios:
  - Verificar que la consulta excluye alumnos dados de baja.
  - Verificar que LEFT JOIN con planes clasifica correctamente `sin_plan` vs `por_terminar`.
  - Verificar el cálculo de "semana próxima" (lunes-domingo) con fechas límite.
  - Verificar que el filtro por `profesorId` respeta la asignación (RN-35).

**E2E (endpoint HTTP)**:
- Camino de éxito: profesor autenticado consulta `/api/planes/seguimiento?dias=7` → 200 con la estructura esperada.
- Camino de fracaso:
  - Sin autenticación → 401.
  - Sin permiso `plan:consultar` → 403.
  - `dias=0` o `dias=-1` → 400 (validación DTO).
  - Ruta `/api/planes/seguimiento` no es capturada por `:planId`.

### Frontend

**No se implementan tests unitarios** (convención del equipo: la UI se verifica manualmente). El change no agrega pruebas automatizadas de componentes.

## Decisiones cerradas

- `sin_plan` = el alumno no tiene plan vigente, incluso si existe un plan futuro. La exclusión por "plan posterior" aplica solo a `por_terminar`.
- "Semana próxima" = semana calendario lunes-domingo (RN-40).
- Default N = 7, seleccionable por el usuario.
- La ruta `GET /seguimiento` se declara antes de `GET /:planId`.
- No se agregan reglas nuevas para alumnos inactivos: se excluyen por RN-34 y RN-26 existentes.

---

## Result Contract

```yaml
status: ready_for_specs
executive_summary: >
  Implementa la HU 5 con un endpoint backend que lista alumnos sin plan o con plan por terminar,
  y una página frontend con selector de días y tabla de resultados. Reutiliza infraestructura
  existente (fechaHoyArgentina, FindProfesorActivoByUsuarioIdUseCase, permiso plan:consultar)
  y sigue la arquitectura de capas del proyecto.
artifacts:
  - path: openspec/changes/consult-alumnos-seguimiento/proposal.md
    type: proposal
    status: complete
next_recommended: specs
risks:
  - level: medium
    description: Conflicto de ruta GET /seguimiento vs GET /:planId
    mitigation: Declarar seguimiento antes que :planId y verificar con e2e
  - level: medium
    description: Cálculo incorrecto de "semana próxima" (RN-40)
    mitigation: Helper dedicado con pruebas unitarias y de integración
skill_resolution:
  proposal: complete
  specs: pending
  design: pending
  tasks: pending
```
