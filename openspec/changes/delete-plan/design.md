# Design

## Context

Ver `proposal.md`. El módulo `planes` ya tiene el agregado `Plan`, el alta, la consulta, el listado y la autorización por profesor asignado. `Plan` declara las columnas de auditoría y baja lógica, y el filtro global `bajaLogica` (`deletedAt: null`) ya excluye los planes dados de baja de las lecturas habituales. `Entrenamiento` referencia al plan por `plan_id`. `PlanesModule` necesita comprobar si existen entrenamientos antes de la baja y `EntrenamientosModule` necesita resolver el plan vigente para registrar, por lo que sus contratos públicos forman una dependencia recíproca acotada.

## Goals / Non-Goals

**Goals:**

- Dar de baja lógica un plan del profesor asignado, sin borrar la fila.
- Impedir la baja cuando el plan tiene entrenamientos (RN-15) sin inyectar el repositorio de otro agregado.
- Reutilizar el agregado, la auditoría, la autorización y el patrón de casos de uso existentes.

**Non-Goals:**

- Modificación (HU 6), seguimiento (HU 5), borrado físico y migraciones.
- Una regla nueva por alumno dado de baja: se aplican las reglas existentes y la UI oculta la acción.

## Decisions

### D1. Baja lógica en la raíz del agregado

`Plan.darDeBaja(actorId, momento)` completa `deletedAt`, `deletedById`, `updatedAt` y `updatedById`, y rechaza con `ErrorSemantico` si el plan ya está dado de baja. La operación no borra la fila ni toca los entrenamientos. Alternativa descartada: `em.remove` o borrado físico; perdería la auditoría y rompería la relación con entrenamientos.

### D2. Puerto y transacción

`IPlanRepository.save(plan: Plan): Promise<void>` se implementa en el adaptador con `@Transactional({ context: (self) => self.repositorio })` y persiste el estado actual del agregado mediante `persist` y `flush`. No se agrega migración. Alternativa descartada: un `updateMany` o SQL crudo; saltearía la auditoría y el flujo del caso de uso.

### D3. RN-15 sin acoplar agregados

`PlanesModule` importa `forwardRef(() => EntrenamientosModule)` y consume `ExistsEntrenamientosByPlanUseCase`, que consulta el puerto de entrenamientos. `EntrenamientosModule` importa `forwardRef(() => PlanesModule)` y consume `FindPlanVigenteByAlumnoIdUseCase`, exportado por `PlanesModule`. El repositorio de planes y ambos casos de uso se registran una única vez en sus módulos dueños. Este `forwardRef` recíproco es una excepción puntual y documentada para la dependencia entre las dos capacidades, no un patrón general. No se inyecta `IEntrenamientoRepository` en un caso de uso de planes. Alternativas descartadas: consultar la tabla de entrenamientos desde el repositorio de planes, que viola «un agregado, un puerto», y crear un módulo auxiliar solo para el plan vigente, que duplica composición sin resolver la relación entre las capacidades.

### D4. Autorización y contrato

`DELETE /api/planes/:planId` exige sesión y `plan:eliminar`. El caso de uso resuelve el profesor activo con `FindProfesorActivoByUsuarioIdUseCase`, carga el plan, resuelve el alumno y verifica que esté asignado a ese profesor. Responde `403` si el actor no es el profesor activo asignado, `404` si el plan no existe o está dado de baja, y `409 PLAN_CON_ENTRENAMIENTOS` si tiene entrenamientos. No se agrega bloqueo por alumno inactivo: la UI oculta la acción y rigen las reglas existentes.

### D5. Pruebas

- **Dominio:** `Plan.darDeBaja` completa la auditoría de baja y rechaza una segunda baja.
- **Aplicación:** `DeletePlanUseCase` con dobles de puertos: éxito, `409` por entrenamientos, `403` por profesor no asignado, `404` por plan inexistente.
- **Persistencia:** PostgreSQL real para la baja lógica, la auditoría y la exclusión de lecturas.
- **HTTP:** `204`, `409`, `401`, `403` y `404`.

## Risks / Trade-offs

- **Lecturas que no excluyan la baja** → Mitigación: apoyarse en el filtro global `bajaLogica` y probar el detalle y el listado después de la baja.
- **Carrera entre la verificación de entrenamientos y la baja (deuda vinculada a HU 8)** → La existencia se comprueba fuera de la transacción de baja; un entrenamiento podría registrarse entre ambas operaciones. Se difiere por alcance del MVP y MUST resolverse al implementar HU 8 con una sincronización compartida por ambas escrituras y una prueba concurrente.
- **Alumno inactivo** → Se permite la baja con las reglas existentes; la UI oculta la acción. Queda documentado como decisión de MVP.

## Migration Plan

Sin migración ni cambios de esquema. Rama `feature/delete-plan`; verificación con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate delete-plan --strict`. Rollback: revertir la rama; no hay datos migrados.

## Open Questions

Ninguna que cambie el contrato.
