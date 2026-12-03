# Design

## Context

Ver `proposal.md`. El módulo `planes` ya tiene el alta, el plan vigente y el validador de consulta. El listado P-04 necesita una lectura paginada por actor y el detalle por identificador. No hay que cambiar el esquema: el plan ya guarda el profesor autor, el alumno, el objetivo, los días y las prescripciones.

## Goals / Non-Goals

**Objetivo:** habilitar `GET /api/planes` y `GET /api/planes/:planId` reutilizando el agregado y la autorización existentes.

**Fuera de alcance:** origen del plan (personalizado/copia), copia en el servidor, edición, eliminación, migraciones y cambios de permisos.

## Decisions

### D1. Listado como proyección paginada

`IPlanesListadosReader` en `application/use-cases/list-planes.query.interface.ts` y su adaptador en `infrastructure/queries/mikro-orm-planes-listados.reader.ts`. El puerto recibe `{ actor: ActorConPerfil, page, limit }` y devuelve `{ items: Plan[], total }` con `alumno`, `objetivo`, `prescripcionesSemanales` y `diasPlan` poblados. El caso de uso proyecta `PlanListadoResult` con `cantidadSemanas` y `cantidadDias` derivados de esas colecciones. Se reutiliza la paginación común y el orden `fechaDesde desc, id desc`.

Filtros:
- profesor: `plan.profesor = actor.id` y `plan.alumno.profesorAsignado = actor.id`, con el alumno activo y no dado de baja;
- alumno: `plan.alumno = actor.id`;
- en ambos: plan no dado de baja (filtro global `bajaLogica`).

Alternativa descartada: un `findAll` sin proyección. Traería todos los planes y no paginaría; el listado P-04 necesita páginas.

### D2. Detalle por identificador

Se agrega `findById(planId)` a `IPlanRepository` con el mismo populate del plan vigente. El caso de uso resuelve el actor con `ResolveActorPerfilHelper`, autoriza con `ConsultaPlanesValidator` sobre el alumno del plan y reutiliza `toPlanVigente` para la respuesta: la forma del detalle es la misma que la del plan vigente (bloques, días, prescripciones y fotos). Si el plan no existe, está dado de baja o su alumno no está activo, responde `404 PLAN_NO_ENCONTRADO`; si el actor no es el titular ni el profesor asignado, `403`.

Alternativa descartada: duplicar un `PlanDetalleResult` y un mapper. La estructura observable es idéntica; se reutiliza y se documenta en el controlador.

### D3. Autorización y endpoints

- `GET /api/planes` y `GET /api/planes/:planId` exigen `plan:consultar`. La sesión y el permiso los resuelve el guard global.
- El listado de un profesor solo incluye planes de alumnos que siguen asignados a él; así el listado y el detalle autorizan con el mismo criterio.
- El listado general también filtra por `plan.profesor_id`: el profesor ve solo los planes que él autoría, de modo que la copia del cliente no ofrezca planes de otro profesor (RN-13). El historial con `alumnoId` no filtra autor y muestra los planes de cualquier profesor para ese alumno.
- El detalle no revela un plan ajeno: autoriza antes de mapear.
- `GET /api/planes/vigente/:alumnoId` se conserva sin cambios y se declara antes de `:planId`.

### D4. Sin filtros de origen

El modelo no guarda si un plan es personalizado o copia. El endpoint no acepta ese filtro y la pantalla P-04 mostrará «Todos» como único filtro disponible; las pestañas restantes quedan deshabilitadas hasta que exista el dato. Copiar sigue siendo un flujo del cliente y no se expone en el servidor.

### D5. Pruebas

- **Aplicación:** `ListPlanesUseCase` (proyección, paginación, actor) y `GetPlanDetalleUseCase` (404, 403, orden y fotos) con dobles de puertos.
- **Persistencia:** lector con PostgreSQL real para profesor/alumno, exclusiones, orden, paginación y conteos; `findById` con populate.
- **HTTP:** `200` de listado y detalle, `401`, `403` por permiso o plan ajeno, `404` por plan inexistente o dado de baja y `400` por identificador inválido.

## Risks / Trade-offs

- **Colecciones en el listado:** poblar prescripciones y días por página agrega consultas; el límite de 100 acota el costo. Si crece, se reemplaza por conteos en SQL sin cambiar el contrato.
- **Alumno reasignado:** el listado del profesor deja de mostrar los planes de un alumno que ya no tiene asignado, en línea con la autorización del detalle.
- **Origen del plan:** sin campo en el modelo, «Personalizados/Copias» no se puede implementar; queda como deuda explícita.
- **Fotos:** el detalle firma cada foto con `ResolveFotoUrl`, igual que el plan vigente.

## Migration Plan

Sin migración ni cambios de esquema. Se implementa en una rama `feature/add-plan-list` y se verifica con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-plan-list --strict`.

## Open Questions

Ninguna que cambie el contrato. El origen del plan y la copia quedan fuera de alcance.
