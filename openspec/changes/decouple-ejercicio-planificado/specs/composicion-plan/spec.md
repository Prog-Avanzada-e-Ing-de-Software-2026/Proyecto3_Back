# Spec Delta

## Purpose

Conservar la composición de los planes en bloques comunes de movilidad y core y un bloque de fuerza propio de cada día, sin perder el orden de los ejercicios al guardar y recuperar la planificación.

## ADDED Requirements

### Requirement: Recuperación de los bloques del plan

El sistema SHALL conservar por separado los ejercicios y su orden en movilidad, core y fuerza de cada día al guardar y recuperar un plan. Movilidad y core SHALL ser comunes a todos sus días. Trazabilidad: RN-01, RN-02; HU 1, HU 3.

#### Scenario: Recuperación de un plan de dos días

- **GIVEN** un plan con ejercicios de movilidad y core y dos días con ejercicios de fuerza diferentes
- **WHEN** se guarda el plan y se recupera en un contexto de persistencia nuevo
- **THEN** movilidad y core mantienen sus ejercicios y su orden
- **AND** cada día mantiene únicamente sus ejercicios de fuerza en su orden

### Requirement: Pertenencia exclusiva de una inclusión

El sistema MUST impedir que una misma inclusión de un ejercicio planificado se comparta entre bloques, días o planes. Esto no impide planificar el mismo ejercicio del catálogo mediante inclusiones diferentes. Trazabilidad: Ejercicio Planificado del lenguaje ubicuo; RN-02; HU 1.

#### Scenario: Intento de compartir una inclusión

- **GIVEN** una inclusión que pertenece a movilidad de un plan
- **WHEN** se intenta asociar esa misma inclusión también a core, a un día o a otro plan
- **THEN** la escritura se rechaza sin modificar su pertenencia original

#### Scenario: Inclusiones independientes del mismo ejercicio

- **GIVEN** dos planes diferentes que utilizan el mismo ejercicio del catálogo
- **WHEN** se guardan con inclusiones independientes
- **THEN** cada plan conserva su propia inclusión y su orden

### Requirement: Conservación de planes existentes

La actualización de persistencia MUST conservar los ejercicios, el orden, la auditoría y la pertenencia de los planes válidos existentes. Ante datos incompatibles MUST abortar sin perder información. Trazabilidad: RN-01, RN-02; HU 3.

#### Scenario: Actualización de un plan existente

- **GIVEN** un plan existente con movilidad, core y fuerza por día
- **WHEN** se aplica la actualización de persistencia
- **THEN** el plan recuperado conserva las mismas inclusiones, orden, auditoría y pertenencias

#### Scenario: Datos incompatibles

- **GIVEN** una inclusión cuyo bloque no coincide con su contenedor
- **WHEN** se intenta actualizar la persistencia
- **THEN** la actualización aborta sin modificar los datos existentes

#### Scenario: Reversión de la actualización

- **GIVEN** planes válidos almacenados con la nueva representación
- **WHEN** se revierte la actualización
- **THEN** se reconstruyen sus bloques y relaciones anteriores sin perder inclusiones, orden ni auditoría
