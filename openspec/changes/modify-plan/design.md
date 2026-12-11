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

Los hijos internos del agregado (`EjercicioPlanificado`, `PrescripcionSemanal` y `DiaDelPlan`) se reemplazan físicamente en la transacción de edición. No tienen historia independiente y ningún agregado externo los referencia: `Entrenamiento` referencia al `Plan`, no al día ni a la semana. La baja lógica se reserva para el `Plan`, que conserva su auditoría; el historial de entrenamientos no depende de esos hijos. Los VO se reemplazan (nunca se mutan) y, para `DiaDelPlan`, se conserva la identidad de los días existentes reconciliando por `id`; solo se eliminan los días que ya no forman parte del plan. Esta excepción puntual a `AGENTS.md` §6.3 queda expresamente aceptada para los días retirados y registrada como DT-004 en `docs/deuda-tecnica.md`; no se extiende a otros agregados.

### D7. Identidad de los días en el detalle

`DiaDelPlanDetalladoResult` y `DiaDelPlanDetalladoResponse` agregan `id`, y `toPlanDetallado` lo proyecta. El cliente reordena días enviando esos `id` en `UpdatePlanDto.dias`; la raíz reconcilia por `id` (D6), de modo que el reordenamiento conserva la identidad del día. Alternativa descartada: reordenar por `orden` sin `id`; obligaría a borrar y recrear los días y perdería su identidad.

## Deuda de auditoría

Registro formal: DT-002 y DT-005 en `docs/deuda-tecnica.md`.

La revisión del cambio señaló una inconsistencia entre la implementación de este
cambio y `AGENTS.md` §6.2, regla 1: la entidad declara las seis columnas de
auditoría y **el flujo de aplicación que la crea o la modifica las completa**;
la entidad nunca las escribe. Hoy no se cumple del todo en el dominio del plan.

### Métodos afectados

- `PlanFactory.crear` (`src/modules/planes/domain/factories/plan.factory.ts`).
- `PlanReconciler.preparar` (`src/modules/planes/domain/services/plan.reconciler.ts`), invocado por `Plan.actualizar`.

### Por qué es inconsistente

- Ambos métodos construyen los hijos nuevos del agregado
  (`EjercicioPlanificado`, `DiaDelPlan`, `PrescripcionSemanal`) y les asignan la
  auditoría de **alta** (`createdAt`, `createdById`, con `updatedAt`/`updatedById`
  y `deletedAt`/`deletedById` en `null`) dentro de una regla de dominio. El actor
  y el instante son decisiones de aplicación (§6.2, regla 2), no del agregado.
- El dominio recibe `actorId` y el instante en `CrearPlanInput`/`ActualizarPlanInput`
  y los propaga a los hijos, de modo que una entidad que debería limitarse a sus
  invariantes termina completando auditoría. La asimetría alta/edición refuerza
  el problema: al alta los campos de edición quedan en `null` y en la modificación
  el flujo de aplicación es quien debería completarlos.
- En la edición, `Plan.actualizar` trata por igual a los días conservados y a los
  nuevos al reconstruir sus ejercicios: no distingue la auditoría de creación de
  la de actualización por día.

La revisión aceptó **documentar** esta inconsistencia como deuda pendiente en vez
de forzar un refactor riesgoso dentro de este cambio, porque toca la firma del
dominio, la factory y el contrato de `Plan`/hijos en los dos flujos (alta y
modificación) y merece su propio cambio transversal con pruebas propias.

### Refactor planificado (cambio transversal posterior)

1. El flujo de **aplicación** asigna la auditoría de creación de los hijos nuevos
   en ambos flujos: `CreatePlanUseCase` y `UpdatePlanUseCase` completan
   `createdAt`/`createdById` de los hijos nuevos, y `PlanFactory.crear` /
   `PlanReconciler.preparar` dejan de recibir y escribir auditoría. Los hijos
   conservan solo su contrato de construcción de negocio.
2. Se mantiene la regla de que `createdAt`/`createdById` son inmutables.
3. Deudas 4.3.2 y 5.3.1: hoy `UpdatePlanUseCase` asigna
   `updatedAt`/`updatedById` a **todos** los días existentes
   (`dia.id !== undefined`), aunque solo se haya reordenado el plan o cambiado
   el contenido de algunos. El refactor debe comparar contenido y orden para
   actualizar solo los días que realmente cambian y no marcar como editados a
   los días conservados sin cambios; un reordenamiento no debe reescribir la
   auditoría de edición de los demás días.
4. La corrección aplica a los dos flujos de forma consistente y se demuestra con
   pruebas de dominio, aplicación e integración de auditoría.

Mientras tanto, la implementación actual conserva el comportamiento aprobado por
la revisión y esta deuda queda explícita para el refactor transversal.

## Deuda de borrado evitable de VOs

La reconciliación (`PlanReconciler.preparar`) reconstruye y reemplaza **todos**
los value objects internos (`EjercicioPlanificado` de movilidad, core y días, y
todas las `PrescripcionSemanal`) sin comparar si su valor cambió. Como los VO no
tienen identidad propia, el puerto no puede distinguir los que se conservan de
los que desaparecen: `nativeDelete`/`remove` borra físicamente las filas
existentes y vuelve a insertar las nuevas, incluso cuando el contenido es el
mismo.

Consecuencias: se generan `DELETE`/`INSERT` innecesarios, se pierden las filas
anteriores (y su auditoría de alta) de los VO que en realidad no cambiaron y
crece el costo de cada edición.

**Refactor propuesto (no incluido en este cambio):** comparar los VO por valor
(ejercicio, orden, prescripción) y conservar las filas equivalentes, borrando
solo las que ya no forman parte del plan. `DiaDelPlan` ya conserva su identidad
reconciliando por `id`; el tratamiento de los VO es la parte pendiente. Se deja
documentado como deuda porque requiere definir la igualdad por valor y sus
pruebas de integración.

## Risks / Trade-offs

- **Reemplazo de colecciones en MikroORM** → Mitigación: reemplazar los hijos dentro de la misma transacción y cubrir con integración que no queden huérfanos ni duplicados.
- **Solapamiento concurrente** → Mitigación: lock por alumno y restricción de exclusión de la base.
- **Entrenamientos existentes** → Mitigación: no tocar la colección y probar que el entrenamiento conserva sus series.
- **Alumno inactivo** → Se permite con las reglas existentes; la UI oculta la acción.

## Migration Plan

Sin migración ni cambios de esquema. Rama `feature/modify-plan`; verificación con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate modify-plan --strict`. Rollback: revertir la rama.

## Open Questions

Ninguna que cambie el contrato.
