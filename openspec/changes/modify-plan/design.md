# Design

## Context

Ver `proposal.md`. El módulo `planes` ya tiene el agregado, el alta, la consulta, el listado, la baja y la autorización por profesor asignado. `PlanFactory` y `PlanValidator` concentran las invariantes de composición; `IPlanRepository.registrar` resuelve la numeración y el solapamiento en una transacción. El detalle ya proyecta el plan con `toPlanDetallado`. `bajaLogica` excluye los planes dados de baja y `Populate` trae `alumno.profesorAsignado`.

## Goals / Non-Goals

**Goals:**

- Modificar un plan reutilizando el agregado, `PlanValidator` y el patrón de casos de uso.
- Recalcular `fechaHasta`, preservar identidad y entrenamientos, y bloquear planes finalizados.
- Verificar el solapamiento excluyendo el propio plan, en una transacción.

**Non-Goals:**

- Eliminar (HU 7), seguimiento (HU 5), cambiar alumno o número, migraciones.
- Una regla nueva por alumno inactivo: la UI oculta la edición y rigen las reglas existentes.

## Decisions

### D1. DTO de modificación reutilizando el alta

`UpdatePlanDto` se define con `OmitType(CreatePlanDto, ['alumnoId'])` de `@nestjs/mapped-types`: reutiliza validadores, mensajes y Swagger, y excluye alumno y número. `forbidNonWhitelisted` rechaza `alumnoId`/`numeroPlan` con `400`. Alternativa descartada: un DTO paralelo con las mismas reglas; duplicaría validación y podría divergir.

### D2. Edición dentro de la raíz del agregado

`Plan.actualizar(datos)` (o `aplicarEdicion`) valida con `PlanValidator` la duración, los días, los bloques, la repetición por día y la cantidad de prescripciones; recalcula `fechaHasta` con el mismo cálculo del alta; reemplaza `movilidad`, `core`, `diasPlan` y `prescripcionesSemanales` creando los hijos con el mismo `plan` y actor; y completa `updatedAt`/`updatedById`. Conserva `id`, `numeroPlan`, `alumno`, `fechaRegistro` y la colección `entrenamientos` sin tocarla. Alternativa descartada: construir un `Plan` nuevo y copiar campos; cambiaría la identidad, el número y la auditoría de alta.

### D3. Actualización transaccional y solapamiento

`IPlanRepository.actualizar(plan)` se implementa con `@Transactional` y persiste el agregado. Dentro de la transacción se reutiliza el lock de aplicación por alumno y se verifica el solapamiento con otros planes del alumno **excluyendo `plan.id`**; la restricción de exclusión de PostgreSQL sigue siendo la última defensa. Alternativa descartada: validar en el caso de uso antes de escribir; es una carrera.

### D4. Autorización y errores

`PUT /api/planes/:planId` exige `plan:editar`. El caso de uso resuelve el profesor activo, carga el plan, carga el alumno y verifica `estaAsignadoA`. Responde `403` si el actor no es el profesor asignado, `404` si el plan no existe o está dado de baja, y `409 PLAN_FINALIZADO` si `plan.situacion(hoy)` es `finalizado`. No se agrega bloqueo por alumno inactivo.

### D5. Situación en el detalle

`PlanDetalladoResult` agrega `situacion`, calculada con `fechaHoyArgentina()` y `Plan.situacion(hoy)` al mapear. Es derivada y no se persiste; la UI la usa para ocultar la acción de editar.

### D6. Pruebas

- **Dominio:** `Plan.actualizar` valida las invariantes, recalcula `fechaHasta`, conserva identidad y no toca `entrenamientos`.
- **Aplicación:** `UpdatePlanUseCase` (éxito, `409` finalizado, `409` solapado, `403` no asignado, `404` inexistente).
- **Persistencia:** PostgreSQL real para solapamiento excluyendo el propio plan, auditoría de edición y conservación de entrenamientos.
- **HTTP:** `200`, `400`, `401`, `403`, `404` y `409`.

### D6. Política de hijos internos

Los hijos internos del agregado (`EjercicioPlanificado`, `PrescripcionSemanal` y `DiaDelPlan`) se reemplazan físicamente en la transacción de edición. No tienen historia independiente y ningún agregado externo los referencia: `Entrenamiento` referencia al `Plan`, no al día ni a la semana. La baja lógica se reserva para el `Plan`, que conserva su auditoría; el historial de entrenamientos no depende de esos hijos. Los VO se reemplazan (nunca se mutan) y, para `DiaDelPlan`, se conserva la identidad de los días existentes reconciliando por `id`; solo se eliminan los días que ya no forman parte del plan.

## Risks / Trade-offs

- **Reemplazo de colecciones en MikroORM** → Mitigación: reemplazar los hijos dentro de la misma transacción y cubrir con integración que no queden huérfanos ni duplicados.
- **Solapamiento concurrente** → Mitigación: lock por alumno y restricción de exclusión de la base.
- **Entrenamientos existentes** → Mitigación: no tocar la colección y probar que el entrenamiento conserva sus series.
- **Alumno inactivo** → Se permite con las reglas existentes; la UI oculta la acción.

## Migration Plan

Sin migración ni cambios de esquema. Rama `feature/modify-plan`; verificación con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate modify-plan --strict`. Rollback: revertir la rama.

## Open Questions

Ninguna que cambie el contrato.
