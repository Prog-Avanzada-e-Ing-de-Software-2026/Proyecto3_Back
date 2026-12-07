# Spec Delta

## Purpose

Permite al alumno registrar los ejercicios y las series de su entrenamiento y consultar lo realizado para seguir su evolución.

## ADDED Requirements

### Requirement: Autorizar el registro al alumno activo

El sistema SHALL permitir el registro únicamente al alumno activo de la sesión que tenga el permiso `entrenamiento:crear`. Trazabilidad (HU 8, RN-28 y RN-34).

#### Scenario: Alumno activo sin profesor asignado

- **Given** un alumno activo con sesión válida, permiso de registro y plan vigente, sin profesor asignado
- **When** finaliza un entrenamiento válido
- **Then** el sistema registra el entrenamiento a su nombre

#### Scenario: Solicitud sin acceso de registro

- **Given** un solicitante sin sesión válida, sin el permiso requerido o sin un perfil de alumno activo
- **When** solicita el registro
- **Then** el sistema devuelve `401` si falla la autenticación o `403` si falla la autorización
- **And** no guarda el entrenamiento ni sus ejercicios o series

### Requirement: Asignar la fecha y el plan vigente al finalizar

El sistema SHALL asignar el instante del servidor y asociar el plan vigente del alumno en la fecha de Argentina correspondiente a ese instante. Día y semana se usan como guía durante la carga. Trazabilidad (HU 8, RN-16, RN-17 y RN-18).

#### Scenario: Cambia el plan durante la carga

- **Given** un alumno que usó como guía un plan que dejó de estar vigente y tiene otro plan vigente en la fecha de Argentina
- **When** finaliza el entrenamiento con ejercicios válidos
- **Then** el sistema guarda el instante de finalización y lo asocia al nuevo plan vigente
- **And** el entrenamiento finalizado no conserva el día ni la semana elegidos

#### Scenario: El alumno ya no tiene plan vigente

- **Given** un alumno activo sin plan vigente al finalizar
- **When** envía ejercicios y series válidos
- **Then** el sistema devuelve `409 PLAN_VIGENTE_NO_ENCONTRADO` y no guarda el entrenamiento

#### Scenario: La solicitud intenta fijar titular, fecha o guía

- **Given** una solicitud que incluye `alumnoId`, `fecha`, `planId` o un dato de selección de día o semana
- **When** se envía a `POST /api/entrenamientos`
- **Then** el sistema devuelve `400` por campos ajenos al contrato

### Requirement: Consultar las referencias para cargar un entrenamiento

El sistema SHALL permitir usar las lecturas existentes de plan vigente, catálogo y última carga para elegir y cargar ejercicios. Trazabilidad (HU 8, HU 10 y RN-16).

#### Scenario: Consultar la guía y elegir un ejercicio

- **Given** un alumno con plan vigente y una selección de día y semana en el formulario
- **When** obtiene el plan vigente y selecciona un ejercicio de la guía o del catálogo
- **Then** dispone de movilidad, core y fuerza del día seleccionado con las prescripciones de la semana elegida
- **And** las lecturas de plan, catálogo y detalle ofrecen la foto de cada ejercicio cuando está disponible
- **And** la consulta de última carga devuelve la fecha y las series de su última ejecución de ese ejercicio, o `ultimaCarga: null` si aún no lo realizó

### Requirement: Registrar los ejercicios realizados sin duplicados

El sistema SHALL aceptar un subconjunto de ejercicios de la guía y cualquier otro ejercicio disponible en el catálogo. Cada ejercicio MUST aparecer una única vez. Trazabilidad (HU 8, RN-16 y RN-21).

#### Scenario: Omitir ejercicios y registrar uno ajeno a la guía

- **Given** un alumno que omitió ejercicios de la guía y agregó otro del catálogo
- **When** finaliza con series válidas
- **Then** se registran únicamente los ejercicios enviados

#### Scenario: Repetir un ejercicio o enviar uno no disponible

- **Given** una solicitud con el mismo ejercicio dos veces o con un ejercicio inexistente o dado de baja
- **When** se intenta finalizar
- **Then** el sistema devuelve `400` por duplicado o `404 EJERCICIO_NO_ENCONTRADO` por ejercicio no disponible
- **And** no guarda el entrenamiento ni sus ejercicios o series

### Requirement: Validar las series y la composición del entrenamiento finalizado

El entrenamiento finalizado MUST incluir al menos un ejercicio con una o más series por ejercicio. Cada serie MUST tener una cantidad entera mayor o igual a 1 y admitir un peso numérico mayor o igual a 0, nulo u omitido. El comentario es opcional. Trazabilidad (HU 8, RN-22 y RN-23).

#### Scenario: Finalizar con pesos opcionales y un comentario

- **Given** un ejercicio con series de cantidad válida y pesos cero, nulo u omitido
- **When** se finaliza el entrenamiento con un comentario
- **Then** se conservan las cantidades, el peso cero, los pesos ausentes y el comentario

#### Scenario: Rechazar un entrenamiento incompleto o con series inválidas

- **Given** una solicitud sin ejercicios, con algún ejercicio sin series, con cantidad inválida o con peso inválido
- **When** se intenta finalizar
- **Then** el sistema devuelve `400`
- **And** no registra datos parciales del entrenamiento

#### Scenario: Rechazar una serie fuera del rango o precisión admitidos

- **Given** una serie con cantidad mayor que 2147483647 o con peso mayor que 9999,99 o con más de dos decimales significativos
- **When** se intenta finalizar
- **Then** el sistema devuelve `400` sin guardar ni redondear la serie

### Requirement: Confirmar el registro y publicarlo en las consultas

El sistema SHALL guardar el entrenamiento completo en una sola operación. Ante éxito, `POST /api/entrenamientos` MUST devolver `201` con `id`, `fecha` en ISO 8601 y `plan` con `id` y `numeroPlan`. Trazabilidad (HU 8, HU 9, HU 10 y RN-24).

#### Scenario: Confirmación después de corregir lo cargado

- **Given** un alumno que corrigió ejercicios y series en el formulario antes de finalizar
- **When** envía el resultado final con éxito
- **Then** recibe el resumen del entrenamiento creado
- **And** historial, detalle y última carga reflejan los datos finales según sus contratos existentes
- **And** el entrenamiento finalizado queda inmutable

#### Scenario: Falla el guardado del agregado

- **Given** un fallo al guardar una parte del entrenamiento
- **When** la operación falla
- **Then** el entrenamiento, los ejercicios realizados y las series de esa solicitud no quedan registrados
