# Design

## Context

Ver proposal.md. Actualmente Plan tiene ejerciciosPlanificados, y EjercicioPlanificado declara bloque, plan y diaDelPlan. El esquema vigente almacena esas tres propiedades. Las entidades son todavía principalmente atributos; no se agregan endpoints ni casos de uso como parte de este cambio.

El usuario eligió: Plan.movilidad y Plan.core, DiaDelPlan.ejercicios y ninguna referencia de EjercicioPlanificado hacia sus contenedores. DiaDelPlan.plan permanece. Se conserva el identificador técnico y la auditoría del VO.

## Goals / Non-Goals

**Goals:** navegación unidireccional y reconstrucción fiel de las tres colecciones, manteniendo las pertenencias y datos existentes.

**Non-Goals:** implementar el constructor completo del agregado, nuevos flujos de eliminación o una API de planes. No cambiar las reglas de negocio, ni corregir otras discrepancias documentales o de auditoría.

## Decisions

### Colecciones y asociaciones

Plan declara movilidad y core como Collection<EjercicioPlanificado>; DiaDelPlan conserva ejercicios con el mismo tipo. MikroORM representa cada colección mediante ManyToMany propietario unidireccional y una tabla pivote distinta: plan_movilidad, plan_core y dia_del_plan_ejercicio.

Estas tablas son asociaciones técnicas, no nuevos agregados. Preferir pivotes automáticos del ORM, sin clases de dominio artificiales ni atributos de negocio adicionales. Si el mapeo exigiera entidades explícitas, actualizar este diseño antes de ampliar la implementación; las nuevas entidades persistentes deben cumplir la auditoría de AGENTS.md.

EjercicioPlanificado conserva ejercicio, orden, id y sus seis columnas actuales de auditoría. Se retiran plan, diaDelPlan, bloque y los índices dependientes. Se elimina catalogos.ts si permanece sin consumidores. Las colecciones se recuperan ordenadas por orden, con id como desempate técnico, sin modificar los valores existentes.

Alternativas descartadas: mantener bloque con colecciones filtradas conserva el discriminador que se decidió eliminar; tres relaciones inversas contradicen la ausencia de contenedores en el VO; JSON cambia más profundamente el almacenamiento y las referencias al catálogo.

### Exclusividad

ManyToMany es un mecanismo técnico, no la cardinalidad del dominio. Cada pivote impide duplicar una inclusión mediante unicidad del identificador de ejercicio planificado. La exclusividad entre las tres tablas requiere una comprobación transaccional común: restricciones mediante triggers de integridad PostgreSQL que serialicen sobre la fila de EjercicioPlanificado antes de comprobar otras asociaciones. Una actualización sin cambio de valor de orden produce el conflicto de escritura necesario también bajo REPEATABLE READ y SERIALIZABLE, sin modificar los valores de negocio ni auditoría; un bloqueo de lectura por sí solo no refresca esos snapshots. Se verificará expresamente con dos conexiones concurrentes en los tres niveles de aislamiento y rollback. No se confía en una lectura exists previa.

No se usan subscribers ORM ni se introducen reglas del gimnasio en las consultas. Esta comprobación protege la integridad de las relaciones que el nuevo mapeo deja de representar mediante una única fila.

### Migración y compatibilidad

Crear una migración nueva: no editar Migration20261122180000 ni otras migraciones anteriores. Las nuevas tablas referencian plan o dia_del_plan y ejercicio_planificado. Los índices adicionales se justifican por las consultas de las colecciones; la unicidad protege sus inclusiones.

Antes de retirar columnas, comprobar que movilidad/core tienen plan y no día, y fuerza tiene día y no plan. Ante valores incompatibles, abortar: no asignar pertenencias por conjetura ni borrar datos. Copiar las asociaciones conservando los identificadores y la auditoría de las filas existentes. Solo después retirar columnas, índices y restricciones reemplazados.

No ejecutar migraciones contra una base del usuario en este trabajo: la demostración usa PostgreSQL 18 aislado con Testcontainers. Cualquier aplicación fuera de pruebas requiere autorización específica.

## Risks / Trade-offs

- Tres tablas y controles adicionales → aceptados para eliminar contenedores y discriminador del VO; no es la opción más simple de persistencia.
- Compartir inclusiones por el mapeo ManyToMany → unicidad y comprobación transaccional entre asociaciones, con pruebas concurrentes.
- Datos incompatibles anteriores → validación previa y aborto atómico, sin reparación automática.
- Eliminación de enlaces no equivale a borrar el VO → no habilitar borrado por cascada de un ejercicio del catálogo ni borrado indiscriminado de inclusiones. Los futuros comandos de eliminación deberán definir el ciclo de vida a través de sus puertos; este cambio no agrega esos comandos.
- Pruebas de migraciones existentes atraviesan versiones concretas → conservar la cobertura de remove-unused-indexes y ajustar únicamente las expectativas del esquema final.

## Migration Plan

1. Crear asociaciones y controles de integridad en una nueva migración transaccional.
2. Validar y trasladar las pertenencias existentes; retirar las columnas reemplazadas.
3. Actualizar entidades y configuración de pruebas con los mismos nombres de tablas.
4. Demostrar actualización y reversión con datos, más aislamiento entre colecciones y concurrencia.
5. Rollback: restaurar plan_id, dia_del_plan_id y bloque a partir de las asociaciones; reconstruir restricciones e índices anteriores y retirar las tablas nuevas únicamente después de verificar la reconstrucción. No revertir registros incompatibles por descarte.

## Verification

Test-first sobre la interfaz pública del ORM contra PostgreSQL 18 real. Observar RED de recuperación de colecciones antes de cambiar el mapeo; observar GREEN después. Casos de exclusividad dentro de una tabla y entre tablas, dos transacciones concurrentes, datos anteriores válidos e inválidos, rollback y auditoría conservada. No sustituir integridad por mocks ni saltar pruebas por falta de Docker.

Comandos: yarn test test/integration/composicion-plan.spec.ts; yarn typecheck; yarn lint; yarn test; yarn test:e2e; openspec validate decouple-ejercicio-planificado --strict. Después de editar código, codegraph sync -q . antes de reutilizar el índice. La verificación independiente corresponde al riesgo de migración y concurrencia (ítems 1 y 4).

## Delivery

Planificación aprobada para implementar. El usuario autorizó expresamente «Hacelo dentro de la rama actual para que se sume al PR abierto»: trabajar en feature/entidades-base-dominio para el PR #9, como excepción a crear otra rama desde develop. Sin push, merge ni archivado sin autorización adicional.
