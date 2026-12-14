# Tasks

## 1. Esquema

- [x] 1.1 Crear `src/migrations/Migration20261128120000.ts` con los cuatro
      `drop index if exists` en `up` y un `down` que los recree con la
      definición exacta de `Migration20261122180000`; verificar que
      `yarn test test/integration/migracion.spec.ts` aplica y revierte la
      migración sin error.
- [x] 1.2 Retirar los `@Index` de `ejercicio.entity.ts` (`material`, `unidad`),
      `plan.entity.ts` (`objetivo`) y `dia-del-plan.entity.ts` (`plan`,
      `orden`); verificar con `yarn typecheck` y `yarn lint`.

## 2. Prueba de migración

- [x] 2.1 Quitar los cuatro nombres de `INDICES_ESPERADOS` y agregar la
      aserción de ausencia sobre `pg_indexes`; verificar que la prueba falla con
      los índices todavía presentes en la base.
- [x] 2.2 Agregar la prueba de reversión que baja solo esta migración y
      comprueba que los cuatro índices vuelven a existir; verificar con
      `yarn test test/integration/migracion.spec.ts`.

## 3. Verificación

- [x] 3.1 Ejecutar `yarn typecheck && yarn lint && yarn test` y
      `yarn test:e2e`; verificar que las cuatro suites quedan en verde.

## Workflow follow-up

- Archivar el cambio con `openspec archive remove-unused-indexes` después de
  que el usuario lo apruebe y todas las tareas estén completas.
