# Registro de deuda técnica

Este registro distingue la deuda pendiente de las excepciones aceptadas. Cada entrada declara su origen, el alcance y la acción o guardia que evita convertir una limitación puntual en una convención general.

## DT-001 — Concurrencia entre baja de planes y registro de entrenamientos

- **Estado:** pendiente; obligatoria al implementar HU 8.
- **Origen:** PR #22, hallazgo 2.2.3; `openspec/changes/delete-plan/design.md`.
- **Problema:** la comprobación de entrenamientos y la baja lógica del plan no comparten una sincronización transaccional. Un entrenamiento podría registrarse entre ambas operaciones.
- **Acción requerida:** diseñar una sincronización compartida por la baja del plan y el alta del entrenamiento, y demostrar la carrera con una prueba concurrente contra PostgreSQL real. La comprobación previa de existencia no se considera una garantía suficiente.

## DT-002 — Refactor transversal de auditoría de Plan

- **Estado:** pendiente.
- **Origen:** PR #23, hallazgo 4.3.1; PR #24, hallazgo 5.3.1. La sección «Refactor planificado» de `openspec/changes/modify-plan/design.md` también identifica la regla de días modificados como deuda 4.3.2.
- **Problema:** `PlanFactory` y `PlanReconciler` asignan auditoría de alta a componentes nuevos desde dominio, tanto en el alta como en la edición. Además, la edición actualiza `updatedAt`/`updatedById` de todos los días existentes, incluso de los que no cambiaron.
- **Acción requerida:** trasladar la asignación de auditoría al flujo de aplicación en `CreatePlanUseCase` y `UpdatePlanUseCase`, conservar inmutables `createdAt`/`createdById` y actualizar únicamente los días cuyo contenido u orden haya cambiado. Un reordenamiento no debe marcar como editados los demás días.
- **Verificación requerida:** pruebas de dominio, aplicación e integración para alta y edición, incluyendo días sin cambios, días reordenados y días efectivamente modificados.

## DT-003 — Borrado evitable de value objects durante la edición

- **Estado:** pendiente.
- **Origen:** PR #23, hallazgo 4.3.2; `openspec/changes/modify-plan/design.md`.
- **Problema:** cada edición elimina y reconstruye `EjercicioPlanificado` y `PrescripcionSemanal` aunque su valor no haya cambiado. Esto genera escrituras innecesarias y pierde la auditoría de alta de filas equivalentes.
- **Acción requerida:** definir y aplicar comparación por valor —ejercicio, orden y prescripción— para conservar las filas equivalentes y reemplazar solo los valores modificados o retirados.
- **Verificación requerida:** integración que compruebe la conservación de filas y auditoría equivalentes, la ausencia de huérfanos y la integridad de los entrenamientos y sus series.

## DT-004 — Excepción de borrado físico para DiaDelPlan

- **Estado:** excepción aceptada y documentada; no es deuda pendiente.
- **Origen:** PR #23, hallazgo 4.3.6; excepción puntual a `AGENTS.md` §6.3.
- **Decisión:** los días retirados de un plan pueden eliminarse físicamente. Los días conservados mantienen su identidad mediante reconciliación por `id`.
- **Justificación y límite:** `DiaDelPlan` es un componente interno sin historia independiente ni referencias desde otros agregados; `Entrenamiento` referencia al `Plan`, no al día. La excepción se limita a los días retirados durante la edición y no habilita borrado físico de `Plan`, entrenamientos u otros agregados. La baja del plan sigue siendo lógica y conserva su auditoría.
- **Guardia:** las pruebas de integración deben conservar los entrenamientos y sus series, y comprobar que la edición no deja componentes huérfanos.

## DT-005 — Auditoría solo de días efectivamente modificados

- **Estado:** pendiente; se resuelve junto con DT-002.
- **Origen:** regla 4.3.2 documentada en `openspec/changes/modify-plan/design.md` y hallazgo 5.3.1 de PR #24.
- **Regla:** solo los días cuyo contenido u orden haya cambiado reciben `updatedAt`/`updatedById`. Los días conservados sin cambios conservan su auditoría anterior.
- **Motivo de registro separado:** evita que el refactor transversal traslade la auditoría de alta pero omita la regla específica de actualización por cambios reales.

## DT-006 — Literales SQL en la consulta de seguimiento de HU 5

- **Estado:** limitación aceptada con guardia de integración.
- **Origen:** PR #28, hallazgo 6.4.3.
- **Limitación:** la proyección de seguimiento usa nombres literales de tablas y columnas en fragmentos SQL donde el `QueryBuilder` de MikroORM no expresa las condiciones requeridas con la API de condiciones.
- **Guardia:** `test/integration/alumnos-seguimiento.spec.ts`, en la rama de PR #28, ejecuta la consulta contra PostgreSQL real y detecta derivas del esquema que rompan esos literales.
- **Acción futura condicionada:** evaluar metadatos de MikroORM o una composición equivalente del `QueryBuilder` solo si permite reducir los literales sin perder eficiencia ni cambiar el resultado. Cualquier cambio de esquema relacionado debe mantener verde la integración.
