# Spec Delta

## Purpose

Preparar planes de entrenamiento de demostración sobre las personas y ejercicios previamente cargados, sin modificar planes existentes.

## ADDED Requirements

### Requirement: Carga de dos planes completos

El comando `yarn db:seed planes` SHALL agregar dos planes de cuatro semanas para alumnos ficticios distintos, cada uno con su profesor activo asignado y un objetivo del catálogo. Trazabilidad: HU 1, RN-01 a RN-07, RN-10 y RN-11.

#### Scenario: Carga inicial exitosa
- **GIVEN** las personas y los elementos de catálogo requeridos disponibles y activos
- **WHEN** se ejecuta la carga inicial
- **THEN** se crean dos planes, cada uno con movilidad y core comunes, dos días con fuerza y exactamente una prescripción por semana
- **AND** los ejercicios se guardan en orden, sin repetirse dentro del mismo día considerando sus tres bloques
- **AND** cada plan tiene número consecutivo para su alumno, período inclusivo de cuatro semanas y auditoría de alta en todos sus registros

### Requirement: Prevalidación y repetición segura

El comando SHALL omitir un ejemplo existente que coincida con su definición y SHALL rechazar referencias ausentes o dadas de baja, una asignación incompatible o un plan activo solapado del mismo alumno. No SHALL editar, reactivar ni reemplazar planes. Trazabilidad: HU 1, RN-09 a RN-11.

#### Scenario: Segunda ejecución
- **GIVEN** que ambos ejemplos ya existen sin cambios
- **WHEN** se ejecuta nuevamente la carga
- **THEN** no se insertan duplicados ni se modifica la auditoría existente

#### Scenario: Conflicto o dependencia inválida
- **GIVEN** un plan distinto solapado, un alumno sin el profesor de la selección o una referencia requerida no disponible
- **WHEN** se ejecuta el comando
- **THEN** se informa la causa con salida no exitosa y no se inserta ningún ejemplo

#### Scenario: Fallo de persistencia
- **GIVEN** ambas definiciones nuevas y válidas
- **WHEN** falla la escritura de cualquier parte de la carga
- **THEN** no queda persistido un plan nuevo ni sus registros dependientes
