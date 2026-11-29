# Design

## Context

Ver `proposal.md` — Why. El estado actual que condiciona el enfoque:

- Los cuatro índices se crearon en `Migration20261122180000` y además se
  declaran con `@Index` en `Ejercicio` (`material`, `unidad`), `Plan`
  (`objetivo`) y `DiaDelPlan` (`plan`, `orden`).
- `test/integration/migracion.spec.ts` los enumera en `INDICES_ESPERADOS` y
  compara con una aserción de subconjunto sobre `pg_indexes`.
- `Migration20261122180000` ya está aplicada: `AGENTS.md` §8 prohíbe editar una
  migración aplicada, así que la baja va en una migración nueva.
- Las migraciones corren con `transactional: true` y `allOrNothing: true`.
- No hay ninguna consulta implementada que filtre por `material`, `unidad` u
  `objetivo` ni que lea los días de un plan ordenados. `RN-37` y `HU 3` van a
  necesitar esas lecturas cuando se implementen.
- `ejercicio_categoria_id_index` y `plan_profesor_id_index` se conservan: no
  forman parte de este pedido.

## Goals / Non-Goals

**Goals:**

- Dejar el esquema sin los cuatro índices retirados, con la entidad y la
  migración describiendo lo mismo.
- Fijar la ausencia en una prueba: si un índice reaparece, la suite falla.
- Dejar una reversión que restaure los cuatro índices con su definición
  original.

**Non-Goals:**

- Revisar el resto de los índices del esquema.
- Implementar las consultas de `RN-37` o `HU 3`.
- Regenerar el snapshot de migraciones, que ya está desactualizado.

## Decisions

### D1 — Migración nueva con un `down` que recrea los índices

`Migration20261128120000` ejecuta cuatro `drop index if exists` y su `down` los
vuelve a crear con la definición exacta de `Migration20261122180000`.

**Por qué:** `Migration20261122180000` ya está aplicada y `AGENTS.md` §8
prohíbe editarla; el historial de migraciones tiene que seguir siendo un relato
de lo que la base vivió. La reversión explícita es la estrategia de rollback que
`AGENTS.md` §8 exige para un cambio de esquema.

**Alternativas descartadas:**

- Editar `Migration20261122180000`: una base que ya la aplicó no vería el
  cambio, y el historial dejaría de ser confiable.
- Confiar en `schema:update`: `AGENTS.md` §5.7 y §8 lo prohíben explícitamente
  para el esquema.

### D2 — Retirar los decoradores `@Index`

Los cuatro `@Index` se eliminan de las tres entidades.

**Por qué:** con el decorador presente, `migration:create` vuelve a emitir el
índice en el próximo cambio y el modelo describe un esquema que la base ya no
tiene. Entidad y migración son dos relatos del mismo esquema y no pueden
divergir.

**Alternativa descartada:** dejar los decoradores y solo borrar el índice en
PostgreSQL: el esquema generado a partir de las entidades volvería a crearlo.

### D3 — La prueba fija la ausencia y la reversión

`INDICES_ESPERADOS` deja de listar los cuatro nombres, se agrega una constante
con ellos y la prueba verifica que `pg_indexes` no los contenga. Se agrega,
además, una prueba que revierte solo esta migración y comprueba que los cuatro
índices vuelven a existir.

**Por qué:** la aserción actual filtra por `INDICES_ESPERADOS`, así que quitar
un nombre de la lista no hace fallar la suite si el índice sigue en la base. Sin
la aserción negativa, la baja quedaría sin prueba; sin la prueba de reversión, el
`down` quedaría sin verificar.

### D4 — El cambio no lleva delta de spec

No hay comportamiento observable que especificar: los índices son una decisión
de persistencia y rendimiento. `.openspec.yaml` declara `skip_specs: true` en
lugar de inventar un requisito de implementación, que violaría la regla de
especificar solo comportamiento observable.

## Risks / Trade-offs

- **`RN-37` y `HU 3` vuelven a necesitar estos índices** → hoy las tablas están
  vacías y no hay consulta implementada. El cambio que implemente esas lecturas
  vuelve a evaluar el índice que corresponda y lo agrega en su propia migración.
  Es un costo aceptado, no una omisión.
- **`DROP INDEX` toma un lock exclusivo sobre la tabla** → con tablas vacías el
  impacto es nulo. Si la tabla creciera antes de aplicar la migración, la baja
  debería hacerse con `drop index concurrently` fuera de la transacción, porque
  `transactional: true` no lo permite; eso obligaría a una migración específica
  sin transacción.
- **Las claves foráneas quedan sin índice de apoyo** → PostgreSQL no indexa FK.
  Los chequeos de integridad y las bajas de `material`, `unidad` y
  `objetivo_plan` harán un scan de `ejercicio` o `plan`. Es aceptable mientras
  sean operaciones de catálogo de baja frecuencia y las tablas sean chicas.

## Migration Plan

1. Agregar `Migration20261128120000` con los `drop index` y su `down`.
2. Retirar los decoradores `@Index` de las tres entidades.
3. Actualizar `test/integration/migracion.spec.ts`.
4. Verificar con `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`.
5. **Rollback:** `yarn db:migration:down` revierte solo esta migración y recrea
   los cuatro índices con su definición original.

## Open Questions

Ninguna.
