# Design

## Context

Ver `proposal.md`. `GET /api/planes` ya lista planes por actor y `GET /api/planes/:planId` devuelve el detalle. La HU 4 necesita filtrar por un alumno concreto y enriquecer la fila con el profesor autor y la situación. No hay migración.

## Goals / Non-Goals

**Objetivo:** habilitar el historial por alumno con autorización, situación, orden y paginación.

**Fuera de alcance:** copia, edición, eliminación, filtros por rango y cambios de esquema.

## Decisions

### D1. Filtro por alumno en el listado existente

`ListPlanesDto` suma `alumnoId?` (`@Type(() => Number)`, `@IsInt`, `@Min(1)`). `ListPlanesUseCase.execute(pagination, usuarioId, alumnoId?)`:
1. Resuelve el actor activo con `ResolveActorPerfilHelper`.
2. Si viene `alumnoId`, lo busca con `FindAlumnoByIdIncluyendoBajaUseCase`; si no existe o no está activo, responde `404 ALUMNO_NO_ENCONTRADO`; luego autoriza con `ConsultaPlanesValidator` (alumno titular o profesor asignado) y responde `403` si no corresponde.
3. Pasa `alumnoId` al lector.

Alternativa descartada: un endpoint `GET /api/alumnos/:id/planes`. Duplicaría el listado y la paginación; el filtro opcional mantiene un solo contrato.

### D2. Lector y autorización

`ListPlanesQuery` suma `alumnoId?`. El lector:
- con `alumnoId`: filtra `plan.alumno_id = alumnoId`; para profesor agrega `alumno.profesor_asignado_id = actor.id`; para alumno agrega `plan.alumno_id = actor.id` como defensa;
- sin `alumnoId`: conserva el comportamiento del listado por actor;
- en ambos: excluye planes y alumnos dados de baja y ordena `fechaDesde desc, id desc`.
Se popula `profesor` además de `alumno`, `objetivo`, prescripciones y días.

### D3. Situación y autor

`PlanListadoResult` suma `profesor: { id, nombre }` y `situacion: 'finalizado' | 'vigente' | 'futuro'`. El mapper recibe `hoy` (`fechaHoyArgentina`) y compara las fechas inclusivas:
- `finalizado` si `hoy > fechaHasta`;
- `futuro` si `hoy < fechaDesde`;
- `vigente` en el resto.

El detalle sigue usando `GET /api/planes/:planId`; no se duplica.

### D4. Pruebas

- **Aplicación:** situación para fechas pasadas, actuales y futuras; autorización del historial (404, 403, titular, profesor asignado).
- **Persistencia:** historial de un alumno con planes finalizados, vigente y futuros; autor; exclusión de bajas y ajenos; orden y paginación.
- **HTTP:** `GET /api/planes?alumnoId=` con `200`, `403` y `404`; detalle de un plan finalizado; `401/403` de permisos.

## Risks / Trade-offs

- **Alumno inactivo:** se responde `404` para no revelar su existencia, en línea con el historial vacío.
- **Plan de otro profesor:** el profesor asignado ve todo el historial del alumno, incluidos planes de autores anteriores; el autor se muestra en la fila.
- **Costo del listado:** se mantiene el populate por página; el límite de 100 acota el costo.

## Migration Plan

Sin migración. Se verifica con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-plan-history --strict`.

## Open Questions

Ninguna que cambie el contrato. La copia queda para el cambio siguiente.
