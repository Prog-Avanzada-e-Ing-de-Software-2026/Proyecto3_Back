# Proposal

## Why

El backend ya permite registrar (HU 1), consultar el plan vigente (HU 3), listar e historial (HU 4) y eliminar (HU 7), pero no modificar un plan. La HU 6 necesita que el profesor ajuste fechas, objetivo, bloques, días, ejercicios y prescripciones de un plan de un alumno asignado cuando cambian sus necesidades o hay errores, sin tocar los entrenamientos ya registrados.

## What Changes

- Agregar `PUT /api/planes/:planId` para modificar un plan del profesor autenticado sobre un alumno asignado.
- Reutilizar las validaciones del alta (duración 4–12, 1–5 días, bloques no vacíos, sin ejercicio repetido por día, una prescripción por semana).
- Impedir modificar un plan finalizado (RN-14) y rechazar cambios de alumno o número de plan.
- Conservar sin cambios `numeroPlan`, `alumno`, `fechaRegistro` y los entrenamientos registrados.
- Recalcular `fechaHasta` a partir de `fechaDesde` y `cantidadSemanas`.
- Verificar el solapamiento con otros planes del alumno excluyendo el propio plan (RN-09).
- Exponer `situacion` en el detalle para que la UI oculte la edición de un plan finalizado.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `planes`: agrega la modificación de un plan a la capacidad existente de alta, consulta, listado y baja.

## Impact

- **Endpoint:** `PUT /api/planes/:planId` con permiso `plan:editar`.
- **Módulo `planes`:** `UpdatePlanUseCase`, `Plan.actualizar`, `IPlanRepository.actualizar`, `UpdatePlanDto`, ruta, Swagger y pruebas.
- **Detalle:** `PlanDetalladoResult` agrega `situacion` (calculada, sin persistir).
- **Base de datos:** sin migración; se reutilizan tablas, columnas y restricciones existentes.
- **Frontend:** habilita el editor de plan (HU 6) reutilizando `PlanBuilderForm` y `valoresDesdePlan`.
- **Permisos:** `plan:editar` ya existe en el catálogo.

## Fuera de alcance

- Eliminar plan (HU 7).
- Seguimiento de planes (HU 5).
- Cambiar el alumno o el número de plan.
- Migraciones, cambios de esquema y de permisos.
