# Spec Delta

## Purpose

Registrar un plan de entrenamiento para un alumno.

## ADDED Requirements

### Requirement: Registrar un plan para un alumno

El sistema SHALL exponer `POST /api/planes` para que un profesor registre un plan de un alumno con fecha de inicio, cantidad de semanas, objetivo, bloques de movilidad y core, entre 1 y 5 días de fuerza, una prescripción semanal por semana y un comentario opcional. La respuesta SHALL ser `201` con el plan registrado, su número, su fecha de registro y el profesor autenticado (HU 1).

#### Scenario: Alta correcta de un plan

- **GIVEN** un profesor activo y un alumno activo asignado a él
- **WHEN** registra un plan de 4 semanas con movilidad, core y 3 días de fuerza
- **THEN** la API responde `201` con el identificador y número del plan, la fecha de registro y el profesor autenticado, y el plan queda disponible para el alumno

#### Scenario: Plan con comentario y sin comentario

- **WHEN** se registra un plan con un comentario y otro sin él
- **THEN** el primero conserva el comentario sin espacios exteriores y el segundo lo devuelve en `null`

### Requirement: Calcular la fecha de fin y validar la duración

El sistema SHALL calcular la fecha de fin como `fechaDesde + (cantidadSemanas * 7 - 1)` días, ambos inclusive, y MUST aceptar únicamente entre 4 y 12 semanas. La fecha de inicio MUST ser una fecha de calendario válida en formato `YYYY-MM-DD` (HU 1, RN-04).

#### Scenario: Fecha de fin de una duración válida

- **GIVEN** una fecha de inicio del 5 de enero de 2026
- **WHEN** se registra un plan de 4 semanas
- **THEN** la fecha de fin es el 1 de febrero de 2026 y el plan abarca 28 días inclusivos

#### Scenario: Duración fuera del rango

- **WHEN** se registra un plan de 3 o de 13 semanas
- **THEN** la API responde `400` y no se crea ningún plan

### Requirement: Validar los bloques del plan

El sistema SHALL exigir al menos un ejercicio en movilidad y al menos uno en core, compartidos por todos los días, y MUST exigir entre 1 y 5 días, cada uno con al menos un ejercicio de fuerza. Cada bloque MUST conservar el orden en que se envían sus ejercicios (HU 1, RN-01, RN-02 y RN-03).

#### Scenario: Bloque de movilidad vacío

- **WHEN** se registra un plan sin ejercicios de movilidad
- **THEN** la API responde `400` y no se crea el plan

#### Scenario: Cantidad de días inválida

- **WHEN** se registra un plan sin días o con 6 días
- **THEN** la API responde `400` y no se crea el plan

#### Scenario: Día sin ejercicios de fuerza

- **WHEN** se registra un plan con un día cuyo bloque de fuerza está vacío
- **THEN** la API responde `400` y no se crea el plan

### Requirement: Rechazar un ejercicio repetido en el mismo día

El sistema MUST rechazar un plan en el que un ejercicio aparezca más de una vez en un mismo día, considerando movilidad, core y fuerza. Un mismo ejercicio MAY repetirse en días distintos y una misma inclusión de movilidad o core cuenta para todos los días (HU 1, RN-05).

#### Scenario: Ejercicio en movilidad y en la fuerza del día

- **GIVEN** un plan que incluye «Sentadilla» en movilidad
- **WHEN** el día 2 incluye «Sentadilla» en su bloque de fuerza
- **THEN** la API responde `400` y no se crea el plan

#### Scenario: Ejercicio en dos días distintos

- **GIVEN** un plan que incluye «Sentadilla» en la fuerza del día 1
- **WHEN** el día 3 también la incluye en su bloque de fuerza
- **THEN** el plan se registra correctamente

### Requirement: Exigir una prescripción semanal por semana

El sistema SHALL exigir exactamente una prescripción por cada semana del plan, numeradas de 1 a la cantidad de semanas en el orden recibido, y MUST exigir `series`, `cantidadObjetivo`, `rir` y `segundosDeDescanso` en cada una. Una cantidad de prescripciones distinta de la duración MUST rechazarse (HU 1 y RN-07).

#### Scenario: Prescripciones completas

- **WHEN** se registra un plan de 4 semanas con exactamente 4 prescripciones
- **THEN** cada prescripción queda asociada a la semana que indica su posición, de 1 a 4

#### Scenario: Falta o sobra una prescripción

- **WHEN** se registra un plan de 4 semanas con 3 o con 5 prescripciones
- **THEN** la API responde `400` y no se crea el plan

#### Scenario: Prescripción sin descanso

- **WHEN** una prescripción omite `segundosDeDescanso` o envía `series` menor que 1
- **THEN** la API responde `400` y no se crea el plan

### Requirement: Rechazar fechas solapadas y aceptar planes futuros

El sistema MUST rechazar un plan cuyas fechas se solapen con las de otro plan no dado de baja del mismo alumno, y SHALL aceptar un plan cuya fecha de inicio sea posterior a la fecha de fin del último plan del alumno. El solapamiento y la numeración MUST quedar garantizados frente a altas concurrentes (HU 1 y RN-09).

#### Scenario: Plan superpuesto

- **GIVEN** un alumno con un plan del 5 de enero al 1 de febrero
- **WHEN** se registra otro plan del 20 de enero al 16 de febrero
- **THEN** la API responde `409` y el plan existente no cambia

#### Scenario: Plan contiguo o futuro

- **GIVEN** un alumno con un plan que termina el 1 de febrero
- **WHEN** se registra otro plan que empieza el 2 de febrero o más adelante
- **THEN** el plan se registra correctamente

#### Scenario: Altas concurrentes sobre el mismo alumno

- **GIVEN** un alumno sin planes y dos altas simultáneas con el mismo período
- **WHEN** ambas se ejecutan a la vez
- **THEN** exactamente una se registra y la otra responde `409`, y los números de plan no se repiten

### Requirement: Asignar el número de plan automáticamente

El sistema SHALL asignar el número de plan sin intervención del cliente, de forma sucesiva por alumno: el primer plan recibe 1 y cada alta posterior recibe el mayor número usado por ese alumno más uno, considerando también los planes dados de baja. El cliente MUST NOT poder enviar el número (HU 1).

#### Scenario: Numeración sucesiva

- **GIVEN** un alumno con dos planes registrados
- **WHEN** se registra un tercero
- **THEN** recibe el número 3 aunque alguno de los anteriores esté dado de baja

#### Scenario: Número enviado por el cliente

- **WHEN** el cuerpo del alta incluye `numeroPlan`
- **THEN** la API responde `400` y no se crea el plan

### Requirement: Exigir un profesor con perfil activo y un alumno activo asignado

El sistema SHALL exigir una sesión con el permiso `plan:crear`, un perfil de `Profesor` activo y un `Alumno` activo asignado a ese profesor. Un alumno dado de baja MUST rechazarse, aunque el permiso esté presente (HU 1, RN-10 y RN-11).

#### Scenario: Usuario sin perfil de profesor

- **GIVEN** una sesión con `plan:crear` cuyo usuario no tiene perfil de `Profesor`
- **WHEN** intenta registrar un plan
- **THEN** la API responde `403` y no se crea el plan

#### Scenario: Alumno de otro profesor

- **GIVEN** un alumno asignado a otro profesor
- **WHEN** el profesor autenticado intenta registrarle un plan
- **THEN** la API responde `403` y no se crea el plan

#### Scenario: Alumno dado de baja

- **GIVEN** un alumno dado de baja que sigue asignado al profesor autenticado
- **WHEN** intenta registrarle un plan
- **THEN** la API responde `409` y no se crea el plan

#### Scenario: Sesión sin el permiso de alta

- **GIVEN** una sesión vigente sin `plan:crear`
- **WHEN** solicita el alta de un plan
- **THEN** la API responde `403` y no se crea el plan

### Requirement: Devolver la foto vigente de cada ejercicio

Donde la respuesta incluya un ejercicio, el sistema SHALL devolver un enlace temporal a su foto vigente cuando exista y `null` cuando no. El enlace MUST NOT exponer una ruta interna del almacenamiento (HU 1 y RN-39).

#### Scenario: Ejercicio con y sin foto

- **WHEN** se lee un plan que incluye un ejercicio con foto y otro sin ella
- **THEN** el primero trae un enlace temporal y el segundo `null`
