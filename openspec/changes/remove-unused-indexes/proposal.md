# Proposal

## Why

El esquema declara cuatro índices que ninguna consulta del código usa:
`ejercicio_material_id_index`, `ejercicio_unidad_id_index`,
`plan_objetivo_id_index` y `dia_del_plan_plan_orden_index`. `AGENTS.md` §8 y
`docs/agreements/arquitectura.md` §7 exigen evitar los índices «que no tienen
una consulta que los justifique», porque cada uno encarece `INSERT`, `UPDATE` y
`DELETE`. Las tablas están vacías y no existe todavía ninguna operación
implementada que los aproveche, así que hoy solo aportan costo de escritura y
ruido en el esquema.

## What Changes

- Se agrega una migración que elimina los cuatro índices, con un `down` que los
  vuelve a crear con su definición original para que la reversión restaure el
  esquema anterior.
- Se retiran los cuatro decoradores `@Index` de `Ejercicio`, `Plan` y
  `DiaDelPlan`, para que el modelo y el esquema sigan describiendo lo mismo.
- Se actualiza la prueba de migración: deja de esperar los cuatro índices y
  falla si reaparecen.
- **Sin cambios de contrato:** no hay endpoints, DTO ni comportamiento
  observable involucrados.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. El cambio no altera comportamiento observable: solo retira estructura
de persistencia que ninguna consulta justifica hoy. Por eso el `.openspec.yaml`
del cambio declara `skip_specs: true` en lugar de inventar un requisito de
implementación.

## Impact

- **Código afectado:** `src/migrations/` (migración nueva),
  `src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.ts`,
  `src/modules/planes/domain/entities/plan.entity.ts`,
  `src/modules/planes/domain/entities/dia-del-plan.entity.ts` y
  `test/integration/migracion.spec.ts`.
- **Base de datos:** `DROP INDEX` de cuatro índices. Es un cambio de esquema de
  alto riesgo según `AGENTS.md` §8; `design.md` registra la estrategia de
  reversión.
- **API:** sin cambios.
- **Dependencias:** ninguna nueva.
- **Fuera de alcance:**
  - Revisar el resto de los índices del esquema (`ejercicio_categoria_id_index`,
    `plan_profesor_id_index`, `plan_alumno_numero_index`,
    `plan_alumno_fecha_desde_index`, los de `ejercicio_planificado`,
    `entrenamiento`, `ejercicio_realizado` y `serie`): este cambio solo retira
    los cuatro indicados.
  - Implementar las lecturas que en el futuro podrían necesitarlos: `RN-37`
    (elemento en uso) y `HU 3` (detalle del plan con sus días en orden).
  - Regenerar o corregir el snapshot de migraciones, que ya está desactualizado
    respecto de las migraciones aplicadas.
