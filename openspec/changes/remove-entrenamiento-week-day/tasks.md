# Tasks

## 1. Modelo y persistencia

- [x] 1.1 Para el requisito «Conservar el entrenamiento asociado al plan sin semana ni día persistidos», incorporar pruebas de PostgreSQL real con el arnés existente y observar RED: escritura/lectura sin números, conservación de registros anteriores, ausencia de columnas e integridad del plan.
- [x] 1.2 Retirar `nroSemana` y `nroDiaPlan` y actualizar el comentario de la entidad, conservando `plan` intacto; crear una migración nueva para ambas columnas y comprobar GREEN en las pruebas de 1.1.
- [x] 1.3 Para el mismo requisito y su actualización segura, implementar el rollback descrito en el diseño con pruebas contra PostgreSQL: restauración de columnas obligatorias en tabla vacía y rechazo sin mutaciones en tabla poblada, sin inventar datos.

## 2. Verificación integrada

- [x] 2.1 Verificar los escenarios del requisito con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate remove-entrenamiento-week-day --strict`; registrar resultados y cualquier bloqueo real de infraestructura, y obtener verificación independiente del cambio de datos persistidos.

## Workflow follow-up

- Planificación aprobada: «Implementemos». Rama autorizada expresamente: «Si, todos los cambios en la rama y PR actuales». Implementar en `feature/entidades-base-dominio`. Commit autorizado posteriormente: «Genial, podes hacer el/los commits correspondientes». Push no autorizado.
- No aplicar la migración sobre bases compartidas ni archivar sin autorización del usuario.

## Verification evidence

- RED: 6 casos fallidos y 1 aprobado contra el modelo anterior; falla por `Entrenamiento.nroSemana` obligatorio y por las columnas todavía existentes.
- GREEN: 7 casos aprobados con PostgreSQL 18 temporal; incluye migración con filas previas y ambos escenarios de rollback.
- `yarn typecheck`, `yarn lint`, `yarn check:docs` y validación OpenSpec estricta aprobados.
- `yarn test:e2e`: 57 pruebas aprobadas en 5 archivos. `yarn test --maxWorkers=2`: 266 pruebas aprobadas en 44 archivos. La primera ejecución de `yarn test` aprobó los 266 casos, pero falló por timeout en ocho hooks de cierre de contenedores; la repetición con concurrencia acotada terminó con código 0, sin modificar configuración ni omitir pruebas.
- Verificación independiente: 3 probes aprobados en PostgreSQL temporal; confirma también coincidencia del esquema con metadata, conservación de `prescripcion_semanal.nro_semana`, ausencia de defaults en rollback y rechazo incluso con filas dadas de baja. Comprobación del padre: los mismos 3 probes aprobados. Las aserciones adicionales se consolidaron en la suite del cambio; ejecución final de sus 7 casos, typecheck y lint aprobados.
- Sin cambios en migraciones históricas, sin ejecución sobre bases compartidas, sin push ni archivado. El commit reúne entidad, migración, pruebas y planificación como una sola unidad de comportamiento.
- El sandbox impide cargar el binding nativo de SWC; las pruebas reales se ejecutaron con escalación aprobada, sin cambiar dependencias ni configuración.
- Risk: item 1 (la migración elimina datos persistidos de semana y día). RDD desactivado por configuración local; no se inició revisión nativa.
