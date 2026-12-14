# Spec Delta

## Purpose

Permitir que un profesor elija, del catálogo vigente, el objetivo que exigirá el alta de un plan de entrenamiento.

## ADDED Requirements

### Requirement: Listar los objetivos de plan vigentes

El sistema SHALL exponer `GET /api/objetivos-plan`, que devuelve únicamente los objetivos no dados de baja con identificador, nombre y descripción. Los objetivos dados de baja MUST quedar fuera de los resultados y del cálculo de páginas (HU 1).

#### Scenario: Objetivo dado de baja

- **GIVEN** un objetivo de plan dado de baja
- **WHEN** se consulta el catálogo de objetivos
- **THEN** el objetivo no aparece en los resultados

#### Scenario: Objetivo sin descripción

- **GIVEN** un objetivo vigente sin descripción
- **WHEN** se consulta el catálogo
- **THEN** la respuesta lo incluye con `descripcion: null`

### Requirement: Paginar el catálogo de objetivos

El sistema SHALL aceptar `page` y `limit` como parámetros opcionales con valores iniciales 1 y 10, y MUST devolver `items`, `page`, `limit` y `totalPages`. El orden MUST ser estable por nombre ascendente y, ante empate, por identificador ascendente (HU 1).

#### Scenario: Listado completo en una página

- **GIVEN** 3 objetivos vigentes
- **WHEN** se consulta el catálogo sin parámetros
- **THEN** la respuesta incluye los 3 objetivos con `page: 1`, `limit: 10` y `totalPages: 1`

#### Scenario: Límite fuera de rango

- **WHEN** se consulta con `page=0` o `limit=101`
- **THEN** la API responde `400`

### Requirement: Exigir sesión y permiso de consulta de objetivos

La operación SHALL exigir una sesión vigente y el permiso `objetivo-plan:consultar`. Sin sesión MUST responder `401` y sin el permiso MUST responder `403` (HU 1).

#### Scenario: Solicitud sin permiso

- **GIVEN** una sesión vigente sin `objetivo-plan:consultar`
- **WHEN** solicita el catálogo de objetivos
- **THEN** la API responde `403`
