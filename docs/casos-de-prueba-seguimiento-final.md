# Casos de prueba — HU 11, HU 12 y HU 13

Identificadores propuestos. Estado pendiente. Formato según docs/agreements/testing.md, sección 6. Usar Vitest; integración con NestJS, MikroORM y PostgreSQL 18 mediante Testcontainers cuando corresponda. Cada ejemplo parte de los datos originales, aislados. No repetir toda la matriz unitaria por HTTP. Fechas ISO en hora de Argentina; extremos inclusivos. Los identificadores son alias de prueba.

## Datos comunes

Fecha de referencia: 2026-12-11. Congelar el reloj para las pruebas de valores por defecto.

Alex y Pedro están asignados al profesor Juan; Ale al profesor Marcos; Lucas no tiene profesor ni entrenamientos. Todos activos y con los permisos correspondientes. Pedro nunca realizó Press de banca. Ale tiene una marca superior a Alex. El catálogo contiene Press de banca, Dominadas, Sentadilla y Press militar (nunca realizado por Alex).

Alex tiene 50 entrenamientos finalizados, 45 con Press de banca, repartidos entre planes válidos sucesivos sin superposición. Las sesiones son distintas y no se superponen. Cada fila contiene además Sentadilla (40 kg × 10, 45 kg × 8, 45 kg × 7); los guiones indican ejercicio no realizado. Las series se expresan como peso en kg × cantidad; «ausente» indica peso no registrado. La hora corresponde a la fecha utilizada por las consultas.


| ID | Fecha y hora | Press de banca (tres series) | Dominadas (tres series) |
| --- | --- | --- | --- |
| E01 | 2026-06-11 00:00 | 55 × 11, 60 × 6, 60 × 5 | ausente × 6, 0 × 8, ausente × 7 |
| E02 | 2026-06-14 18:00 | 55 × 12, 60 × 7, 60 × 6 | — |
| E03 | 2026-06-15 18:00 | 55 × 13, 60 × 8, 60 × 7 | — |
| E04 | 2026-06-21 18:00 | 55 × 14, 60 × 9, 60 × 8 | ausente × 9, 0 × 8, ausente × 7 |
| E05 | 2026-06-22 18:00 | 62.5 × 4, 62.5 × 5, 57.5 × 10 | — |
| E06 | 2026-06-28 18:00 | 57.5 × 11, 62.5 × 6, 62.5 × 5 | — |
| E07 | 2026-06-30 23:59:59.999 | 52.5 × 17, 57.5 × 12, 57.5 × 11 | — |
| E08 | 2026-07-01 00:00 | 57.5 × 13, 62.5 × 8, 62.5 × 7 | — |
| E09 | 2026-07-05 18:00 | — | — |
| E10 | 2026-07-06 18:00 | 60 × 10, 65 × 5, 65 × 4 | — |
| E11 | 2026-07-08 18:00 | 60 × 11, 65 × 6, 65 × 5 | — |
| E12 | 2026-07-12 18:00 | 67.5 × 11, 72.5 × 6, 72.5 × 5 | 0 × 10, ausente × 12, 0 × 11 |
| E13 | 2026-07-20 18:00 | 67.5 × 11, 72.5 × 6, 72.5 × 5 | 0 × 12, ausente × 10, ausente × 11 |
| E14 | 2026-07-26 18:00 | 57.5 × 17, 62.5 × 12, 62.5 × 11 | — |
| E15 | 2026-07-27 18:00 | 62.5 × 10, 67.5 × 5, 67.5 × 4 | — |
| E16 | 2026-07-31 18:00 | — | — |
| E17 | 2026-08-01 18:00 | 65 × 12, 70 × 7, 70 × 6 | — |
| E18 | 2026-08-02 18:00 | 70 × 7, 70 × 8, 65 × 13 | — |
| E19 | 2026-08-03 18:00 | 65 × 14, 70 × 9, 70 × 8 | — |
| E20 | 2026-08-09 18:00 | 65 × 10, 70 × 5, 70 × 4 | — |
| E21 | 2026-08-17 18:00 | 62.5 × 17, 67.5 × 12, 67.5 × 11 | — |
| E22 | 2026-08-23 18:00 | 67.5 × 12, 72.5 × 7, 72.5 × 6 | — |
| E23 | 2026-08-24 18:00 | — | ausente × 13, 0 × 14, ausente × 12 |
| E24 | 2026-08-31 18:00 | 67.5 × 14, 72.5 × 9, 72.5 × 8 | — |
| E25 | 2026-10-01 18:00 | 70 × 10, 75 × 5, 75 × 4 | — |
| E26 | 2026-10-04 18:00 | 70 × 11, 75 × 6, 75 × 5 | — |
| E27 | 2026-10-05 18:00 | 75 × 6, 75 × 7, 70 × 12 | — |
| E28 | 2026-10-11 18:00 | 65 × 17, 70 × 12, 70 × 11 | ausente × 15, 0 × 14, ausente × 13 |
| E29 | 2026-10-12 18:00 | 72.5 × 14, 77.5 × 9, 77.5 × 8 | — |
| E30 | 2026-10-18 18:00 | 72.5 × 10, 77.5 × 5, 77.5 × 4 | — |
| E31 | 2026-10-19 18:00 | 72.5 × 11, 77.5 × 6, 77.5 × 5 | — |
| E32 | 2026-10-25 18:00 | — | — |
| E33 | 2026-10-31 18:00 | 75 × 13, 80 × 8, 80 × 7 | — |
| E34 | 2026-11-01 18:00 | 75 × 14, 80 × 9, 80 × 8 | — |
| E35 | 2026-11-02 18:00 | 100 × 7, 100 × 8, 95 × 13 | 0 × 15, ausente × 13, 0 × 14 |
| E36 | 2026-11-08 18:00 | 95 × 11, 100 × 6, 100 × 5 | — |
| E37 | 2026-11-09 18:00 | 77.5 × 12, 82.5 × 7, 82.5 × 6 | — |
| E38 | 2026-11-15 18:00 | 77.5 × 13, 82.5 × 8, 82.5 × 7 | — |
| E39 | 2026-11-16 18:00 | 77.5 × 14, 82.5 × 9, 82.5 × 8 | — |
| E40 | 2026-11-22 18:00 | 77.5 × 10, 82.5 × 5, 82.5 × 4 | — |
| E41 | 2026-11-23 18:00 | 95 × 13, 100 × 8, 100 × 7 | — |
| E42 | 2026-11-29 18:00 | 75 × 17, 80 × 12, 80 × 11 | — |
| E43 | 2026-11-30 18:00 | — | ausente × 11, 0 × 12, ausente × 10 |
| E44 | 2026-12-01 18:00 | 80 × 14, 85 × 9, 85 × 8 | — |
| E45 | 2026-12-03 18:00 | 82.5 × 10, 87.5 × 5, 87.5 × 4 | — |
| E46 | 2026-12-05 18:00 | 87.5 × 5, 87.5 × 6, 82.5 × 11 | — |
| E47 | 2026-12-06 18:00 | 82.5 × 12, 87.5 × 7, 87.5 × 6 | — |
| E48 | 2026-12-07 18:00 | 82.5 × 13, 87.5 × 8, 87.5 × 7 | — |
| E49 | 2026-12-11 08:00 | 90 × 10, 95 × 5, 95 × 4 | — |
| E50 | 2026-12-11 17:00 | 85 × 14, 90 × 9, 90 × 8 | ausente × 13, 0 × 12, ausente × 11 |


Otros datos: Pedro tiene dos entrenamientos finalizados (2026-07-05 y 2026-11-15 a las 18:00) con Sentadilla 50 × 8. Ale tiene dos entrenamientos finalizados (2026-07-05 y 2026-11-15 a las 18:00) con Press de banca 150 × 8 y 160 × 5, respectivamente. Lucas no tiene registros. Alex tiene además un entrenamiento en curso el 2026-12-11 a las 18:00 con Press de banca 120 × 8, excluido de las tres consultas. Los casos que finalizan este entrenamiento preparan las condiciones válidas de finalización. No se requiere una segunda fixture longitudinal.

En los resultados, E01–E50 identifican fechas exactas de la tabla; para evolución identifican la mejor serie de ese entrenamiento (ver tabla de referencia siguiente). El orden esperado es cronológico; en asistencias se conservan ambas sesiones del mismo día. Los grupos se identifican por su lunes o primer día de mes, no por un número sin año. En evolución se conserva la fecha real de la marca ganadora.


| ID | Mejor Press de banca | Mejor Dominadas |
| --- | --- | --- |
| E01 | 60 × 6 | 0 × 8 |
| E02 | 60 × 7 | — |
| E03 | 60 × 8 | — |
| E04 | 60 × 9 | ausente × 9 |
| E05 | 62.5 × 5 | — |
| E06 | 62.5 × 6 | — |
| E07 | 57.5 × 12 | — |
| E08 | 62.5 × 8 | — |
| E09 | — | — |
| E10 | 65 × 5 | — |
| E11 | 65 × 6 | — |
| E12 | 72.5 × 6 | ausente × 12 |
| E13 | 72.5 × 6 | 0 × 12 |
| E14 | 62.5 × 12 | — |
| E15 | 67.5 × 5 | — |
| E16 | — | — |
| E17 | 70 × 7 | — |
| E18 | 70 × 8 | — |
| E19 | 70 × 9 | — |
| E20 | 70 × 5 | — |
| E21 | 67.5 × 12 | — |
| E22 | 72.5 × 7 | — |
| E23 | — | 0 × 14 |
| E24 | 72.5 × 9 | — |
| E25 | 75 × 5 | — |
| E26 | 75 × 6 | — |
| E27 | 75 × 7 | — |
| E28 | 70 × 12 | ausente × 15 |
| E29 | 77.5 × 9 | — |
| E30 | 77.5 × 5 | — |
| E31 | 77.5 × 6 | — |
| E32 | — | — |
| E33 | 80 × 8 | — |
| E34 | 80 × 9 | — |
| E35 | 100 × 8 | 0 × 15 |
| E36 | 100 × 6 | — |
| E37 | 82.5 × 7 | — |
| E38 | 82.5 × 8 | — |
| E39 | 82.5 × 9 | — |
| E40 | 82.5 × 5 | — |
| E41 | 100 × 8 | — |
| E42 | 80 × 12 | — |
| E43 | — | 0 × 12 |
| E44 | 85 × 9 | — |
| E45 | 87.5 × 5 | — |
| E46 | 87.5 × 6 | — |
| E47 | 87.5 × 7 | — |
| E48 | 87.5 × 8 | — |
| E49 | 95 × 5 | — |
| E50 | 90 × 9 | ausente × 13 |

## Casos transversales

| **SEG-COM-01** |  |
| --- | --- |
| Scenario Outline | Permitir o rechazar consultas de seguimiento según el usuario y el alumno |
| Flujo | **Given** los datos comunes y el actor &lt;&lt;Actor&gt;&gt;, aplicando la reasignación si se indica.<br>**When** solicita las tres consultas para &lt;&lt;Alumno&gt;&gt; con el período completo y Press de banca.<br>**Then** el acceso tiene el resultado &lt;&lt;Resultado&gt;&gt; y se obtienen &lt;&lt;Asistencias (período completo)&gt;&gt;, &lt;&lt;Récord de Press de banca&gt;&gt; y &lt;&lt;Evolución sin agrupar&gt;&gt;, respectivamente.<br>**And** si se rechaza, no se expone información del alumno. |
| HU asociadas | HU 11, HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.<br>CA: Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.<br>CA: El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado. |
| Tipo de prueba/s | Integración, Unitaria de la autorización |
| Estado | Pendiente |
| Descripción del error | - |

| Actor | Alumno | Asistencias (período completo) | Récord de Press de banca | Evolución sin agrupar | Resultado |
| --- | --- | --- | --- | --- | --- |
| Alex | Alex | 50 | E35 | 45 | Permitido |
| Juan | Alex | 50 | E35 | 45 | Permitido |
| Juan | Pedro | 2 | Sin récord | 0 | Permitido |
| Pedro | Pedro | 2 | Sin récord | 0 | Permitido |
| Marcos | Ale | 2 | 160 × 5, 2026-11-15 | 2 | Permitido |
| Lucas | Lucas | 0 | Sin récord | 0 | Permitido |
| Alex | Pedro | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Pedro | Alex | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Alex | Ale | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Juan | Ale | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Juan | Lucas | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Marcos | Alex | No se devuelve | No se devuelve | No se devuelve | Rechazado |
| Juan | Alex después de reasignarlo a Marcos | No se devuelve | No se devuelve | No se devuelve | Rechazado |

| **SEG-COM-02** |  |
| --- | --- |
| Scenario | Seleccionar alumno y cambiar de selección |
| Flujo | **Given** Juan con Alex y Pedro asignados y Ale asignado a Marcos.<br>**When** abre cada consulta de seguimiento, selecciona Alex y luego Pedro.<br>**Then** el selector ofrece únicamente Alex y Pedro.<br>**And** los resultados de Pedro reemplazan los de Alex; para Press de banca no hay récord ni evolución y en asistencias hay dos registros en el período completo.<br>**When** Alex abre las mismas consultas.<br>**Then** solo puede consultar su propia información. |
| HU asociadas | HU 11, HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.<br>CA: Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados. |
| Tipo de prueba/s | Sistema |
| Estado | Pendiente |
| Descripción del error | - |

| **SEG-COM-03** |  |
| --- | --- |
| Scenario Outline | Consultar el seguimiento de un alumno dado de baja según el actor |
| Flujo | **Given** un alumno activo Bruno asignado a la profesora Laura, con dos entrenamientos finalizados de Press de banca: el 2026-11-10 a las 18:00 con 60 × 8 y 65 × 6, y el 2026-12-01 a las 18:00 con 70 × 5 y 65 × 10.<br>**And** Bruno y Laura tienen los permisos de consulta; se da de baja a Bruno y su usuario, conservando la asignación y el historial.<br>**When** &lt;&lt;Actor&gt;&gt; intenta consultar las tres funcionalidades de Bruno para Press de banca entre 2026-11-01 y 2026-12-11 (asistencias y evolución sin agrupar).<br>**Then** se obtiene &lt;&lt;Resultado&gt;&gt;. |
| HU asociadas | HU 11, HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.<br>CA: Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.<br>CA: El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado. |
| Tipo de prueba/s | Sistema, Integración (ambos ejemplos; para Bruno verificar también el rechazo de una sesión previa a la baja) |
| Estado | Pendiente |
| Descripción del error | - |

| Actor | Resultado |
| --- | --- |
| Laura | Acceso permitido: dos asistencias (10/11 y 01/12), récord 70 × 5 del 01/12; evolución 65 × 6 del 10/11 y 70 × 5 del 01/12; ambos extremos coinciden con esas marcas |
| Bruno | Acceso rechazado: no puede consultar su seguimiento ni obtener datos con una sesión previa a la baja |

| **SEG-COM-04** |  |
| --- | --- |
| Scenario Outline | Validar el período |
| Flujo | **Given** Alex autenticado.<br>**When** consulta asistencias y evolución con &lt;&lt;Desde&gt;&gt; y &lt;&lt;Hasta&gt;&gt;.<br>**Then** el sistema responde según &lt;&lt;Resultado&gt;&gt;. |
| HU asociadas | HU 11, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe exigir un período (fecha desde y hasta, con desde menor o igual a hasta).<br>CA: El sistema debe permitir seleccionar un ejercicio, buscándolo por nombre, y un período (fecha desde y hasta). |
| Tipo de prueba/s | Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Desde | Hasta | Resultado |
| --- | --- | --- |
| 2026-06-11 | 2026-12-11 | Aceptado |
| 2026-12-11 | 2026-12-11 | Aceptado |
| 2024-02-29 | 2024-03-01 | Aceptado |
| 2026-12-11 | 2026-12-10 | Rechazado |
| Ausente | 2026-12-11 | Rechazado |
| 2026-06-11 | Ausente | Rechazado |
| Ausente | Ausente | Rechazado |
| 2026-02-29 | 2026-03-01 | Rechazado |
| 2026-11-31 | 2026-12-11 | Rechazado |
| 11/06/2026 | 2026-12-11 | Rechazado |
| 2026-06-11 | abc | Rechazado |

| **SEG-COM-05** |  |
| --- | --- |
| Scenario Outline | Determinar la mejor serie por peso, cantidad y antigüedad |
| Flujo | **Given** las &lt;&lt;Series (peso × cantidad y fecha/hora del entrenamiento)&gt;&gt; del mismo ejercicio, con la fecha y hora del entrenamiento de cada serie.<br>**When** se determina la mejor serie en el orden indicado y en orden inverso.<br>**Then** en ambos órdenes se obtiene una serie válida según &lt;&lt;Ganadora&gt;&gt;, conservando su peso, cantidad y fecha originales.<br>**And** si hay empate también en fecha y hora, cualquiera de las series empatadas es válida. |
| HU asociadas | HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: Para ejercicios con peso, la mejor serie es la de mayor peso y, si empatan, la de mayor cantidad. Para ejercicios sin peso, la de mayor cantidad.<br>CA: Si hay empate total, el sistema debe mostrar la más antigua.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida. |
| Tipo de prueba/s | Unitaria |
| Estado | Pendiente |
| Descripción del error | - |

| Series (peso × cantidad y fecha/hora del entrenamiento) | Ganadora |
| --- | --- |
| 60 × 10 (2026-06-11 18:00) | 60 × 10 (2026-06-11 18:00) |
| 60 × 15 (2026-06-11 18:00); 80 × 3 (2026-06-12 18:00); 70 × 10 (2026-06-13 18:00) | 80 × 3 (2026-06-12 18:00) |
| 80 × 5 (2026-06-11 18:00); 80 × 8 (2026-06-12 18:00); 75 × 12 (2026-06-13 18:00) | 80 × 8 (2026-06-12 18:00) |
| 80 × 8 (2026-06-11 18:00); 80 × 5 (2026-06-12 18:00); 75 × 12 (2026-06-13 18:00) | 80 × 8 (2026-06-11 18:00) |
| 80 × 8 (2026-06-11 18:00); 80 × 8 (2026-06-12 18:00); 75 × 12 (2026-06-13 18:00) | 80 × 8 (2026-06-11 18:00) |
| 60 × 10 (2026-06-11 18:00); 80 × 8 (2026-06-12 18:00); 80 × 8 (2026-06-13 18:00) | 80 × 8 (2026-06-12 18:00) |
| ausente × 15 (2026-06-11 18:00); ausente × 20 (2026-06-12 18:00); ausente × 10 (2026-06-13 18:00) | ausente × 20 (2026-06-12 18:00) |
| 0 × 12 (2026-06-11 18:00); 0 × 25 (2026-06-12 18:00); 0 × 20 (2026-06-13 18:00) | 0 × 25 (2026-06-12 18:00) |
| ausente × 25 (2026-06-11 18:00); 0 × 20 (2026-06-12 18:00); ausente × 15 (2026-06-13 18:00) | ausente × 25 (2026-06-11 18:00) |
| ausente × 20 (2026-06-11 18:00); 0 × 25 (2026-06-12 18:00); ausente × 15 (2026-06-13 18:00) | 0 × 25 (2026-06-12 18:00) |
| 0 × 25 (2026-06-11 18:00); ausente × 25 (2026-06-12 18:00); 0 × 20 (2026-06-13 18:00) | 0 × 25 (2026-06-11 18:00) |
| ausente × 25 (2026-06-11 18:00); 0 × 25 (2026-06-12 18:00); 0 × 20 (2026-06-13 18:00) | ausente × 25 (2026-06-11 18:00) |
| ausente × 100 (2026-06-11 18:00); 0 × 80 (2026-06-12 18:00); 2.5 × 1 (2026-06-13 18:00) | 2.5 × 1 (2026-06-13 18:00) |
| 2.5 × 5 (2026-06-11 18:00); ausente × 100 (2026-06-12 18:00); 0 × 100 (2026-06-13 18:00) | 2.5 × 5 (2026-06-11 18:00) |
| 22.5 × 12 (2026-06-11 18:00); 22.75 × 8 (2026-06-12 18:00); 22.25 × 15 (2026-06-13 18:00) | 22.75 × 8 (2026-06-12 18:00) |
| 22.75 × 8 (2026-06-11 18:00); 22.75 × 12 (2026-06-12 18:00); 22.5 × 15 (2026-06-13 18:00) | 22.75 × 12 (2026-06-12 18:00) |
| 100 × 1 (2026-06-11 18:00); 90 × 20 (2026-06-12 18:00); 80 × 30 (2026-06-13 18:00) | 100 × 1 (2026-06-11 18:00) |
| 0 × 1 (2026-06-11 18:00) | 0 × 1 (2026-06-11 18:00) |
| ausente × 1 (2026-06-11 18:00) | ausente × 1 (2026-06-11 18:00) |
| 80 × 8 (2026-06-11 08:00); 80 × 8 (2026-06-11 18:00) | 80 × 8 (2026-06-11 08:00) |
| 80 × 8 (2026-06-11 08:00); 80 × 8 (2026-06-11 08:00) | Cualquiera de las dos |
| ausente × 15 (2026-06-11 08:00); 0 × 15 (2026-06-11 08:00) | Cualquiera de las dos, conservando su peso original |

| **SEG-COM-06** |  |
| --- | --- |
| Scenario Outline | Seleccionar un ejercicio del catálogo |
| Flujo | **Given** Alex y el catálogo de los datos comunes.<br>**When** busca &lt;&lt;Búsqueda&gt;&gt; y realiza &lt;&lt;Selección&gt;&gt; en récord y evolución.<br>**Then** se muestra &lt;&lt;Resultado esperado&gt;&gt;. |
| HU asociadas | HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir seleccionar un ejercicio del catálogo, buscando por nombre.<br>CA: El sistema debe permitir seleccionar un ejercicio, buscándolo por nombre, y un período (fecha desde y hasta). |
| Tipo de prueba/s | Sistema |
| Estado | Pendiente |
| Descripción del error | - |

| Búsqueda | Selección | Resultado esperado |
| --- | --- | --- |
| press | Press de banca | Récord E35; evolución 45 marcas en el período completo |
| dom | Dominadas | Récord E28; evolución 9 marcas |
| press | Press militar | Sin registros |
| zzsincoincidencias | Ninguna | Sin coincidencias |

| **SEG-COM-07** |  |
| --- | --- |
| Scenario | Actualizar las tres consultas al finalizar un entrenamiento |
| Flujo | **Given** Alex con los datos comunes y el entrenamiento en curso del 2026-12-11 con Press de banca 120 × 8.<br>**When** consulta las tres funcionalidades para el período completo.<br>**Then** obtiene 50 asistencias, récord E35 y 45 marcas sin agrupar; los extremos son E01 y E50.<br>**When** finaliza el entrenamiento y vuelve a consultar.<br>**Then** obtiene 51 asistencias, récord 120 × 8 del 2026-12-11 y 46 marcas sin agrupar.<br>**And** el último extremo es la nueva marca en cualquier agrupamiento; el primero sigue siendo E01.<br>**And** en asistencias los grupos de la última semana y diciembre aumentan en uno. |
| HU asociadas | HU 11, HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe listar las fechas en que el alumno realizó entrenamientos finalizados dentro del período.<br>CA: El sistema debe mostrar la mejor serie de todo el historial (cantidad, peso y fecha).<br>CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso.<br>CA: El sistema debe mostrar la variación entre la primera y la última mejor serie del período.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Integración |
| Estado | Pendiente |
| Descripción del error | - |

| **SEG-COM-08** |  |
| --- | --- |
| Scenario Outline | Validar los parámetros de las consultas de seguimiento |
| Flujo | **Given** un usuario autorizado.<br>**When** realiza &lt;&lt;Consulta&gt;&gt; con &lt;&lt;Entrada&gt;&gt;.<br>**Then** el sistema informa &lt;&lt;Resultado&gt;&gt;. |
| HU asociadas | HU 11, HU 12, HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero.<br>CA: El sistema debe permitir seleccionar un ejercicio del catálogo, buscando por nombre.<br>CA: El sistema debe permitir seleccionar un ejercicio, buscándolo por nombre, y un período (fecha desde y hasta).<br>CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso. |
| Tipo de prueba/s | Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Consulta | Entrada | Resultado |
| --- | --- | --- |
| Asistencias | Agrupamiento año | Agrupamiento inválido |
| Evolución | Agrupamiento trimestre | Agrupamiento inválido |
| Récord | Ejercicio inexistente | Ejercicio no disponible |
| Evolución | Ejercicio inexistente | Ejercicio no disponible |
| Evolución | Ejercicio ausente | Ejercicio requerido |
| Récord | Identificador de ejercicio 0 | Identificador inválido |
| Asistencias | Identificador de alumno no numérico | Identificador inválido |

## HU 11 — Consultar historial de asistencias

| **SEG-ASIST-01** |  |
| --- | --- |
| Scenario Outline | Inicializar las fechas de asistencias |
| Flujo | **Given** la fecha actual &lt;&lt;Hoy&gt;&gt;.<br>**When** el usuario abre la consulta.<br>**Then** se muestran las fechas &lt;&lt;Desde&gt;&gt; y &lt;&lt;Hasta&gt;&gt;. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: La fechaHasta debe ser por defecto la fecha actual y la fechaDesde debe ser por defecto la de hace un mes. |
| Tipo de prueba/s | Sistema (primer ejemplo, con fecha de referencia; si se ejecuta otro día, ajustar al día actual), Unitaria del cálculo de fechas (todos los ejemplos, con reloj controlado) |
| Estado | Pendiente |
| Descripción del error | - |

| Hoy | Desde | Hasta |
| --- | --- | --- |
| 2026-12-11 | 2026-11-11 | 2026-12-11 |
| 2026-03-31 | 2026-02-28 | 2026-03-31 |
| 2024-03-31 | 2024-02-29 | 2024-03-31 |
| 2026-01-01 | 2025-12-01 | 2026-01-01 |

| **SEG-ASIST-02** |  |
| --- | --- |
| Scenario Outline | Listar los entrenamientos finalizados dentro del período |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta asistencias sin agrupamiento desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt;.<br>**Then** se muestran las fechas de &lt;&lt;Registros esperados&gt;&gt; en orden cronológico y &lt;&lt;Cantidad&gt;&gt; entrenamientos.<br>**And** no se incluyen entrenamientos en curso ni ajenos. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe listar las fechas en que el alumno realizó entrenamientos finalizados dentro del período. |
| Tipo de prueba/s | Sistema (primer ejemplo y el período 2026-12-11 a 2026-12-11), Integración (matriz completa en el nivel principal y variantes representativas en integración si corresponde) |
| Estado | Pendiente |
| Descripción del error | - |

| Desde | Hasta | Registros esperados | Cantidad |
| --- | --- | --- | --- |
| 2026-06-11 | 2026-12-11 | E01, E02, E03, E04, E05, E06, E07, E08, E09, E10, E11, E12, E13, E14, E15, E16, E17, E18, E19, E20, E21, E22, E23, E24, E25, E26, E27, E28, E29, E30, E31, E32, E33, E34, E35, E36, E37, E38, E39, E40, E41, E42, E43, E44, E45, E46, E47, E48, E49, E50 | 50 |
| 2026-06-11 | 2026-06-30 | E01, E02, E03, E04, E05, E06, E07 | 7 |
| 2026-06-30 | 2026-07-01 | E07, E08 | 2 |
| 2026-07-01 | 2026-07-31 | E08, E09, E10, E11, E12, E13, E14, E15, E16 | 9 |
| 2026-07-05 | 2026-07-06 | E09, E10 | 2 |
| 2026-07-06 | 2026-07-12 | E10, E11, E12 | 3 |
| 2026-07-13 | 2026-07-19 | Ninguno | 0 |
| 2026-07-31 | 2026-08-03 | E16, E17, E18, E19 | 4 |
| 2026-08-01 | 2026-08-31 | E17, E18, E19, E20, E21, E22, E23, E24 | 8 |
| 2026-08-31 | 2026-10-01 | E24, E25 | 2 |
| 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| 2026-10-01 | 2026-10-31 | E25, E26, E27, E28, E29, E30, E31, E32, E33 | 9 |
| 2026-10-31 | 2026-11-02 | E33, E34, E35 | 3 |
| 2026-11-01 | 2026-11-30 | E34, E35, E36, E37, E38, E39, E40, E41, E42, E43 | 10 |
| 2026-11-11 | 2026-12-11 | E38, E39, E40, E41, E42, E43, E44, E45, E46, E47, E48, E49, E50 | 13 |
| 2026-12-01 | 2026-12-11 | E44, E45, E46, E47, E48, E49, E50 | 7 |
| 2026-12-11 | 2026-12-11 | E49, E50 | 2 |
| 2026-06-10 | 2026-06-10 | Ninguno | 0 |

| **SEG-ASIST-03** |  |
| --- | --- |
| Scenario Outline | Agrupar asistencias por semana |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta asistencias por semana desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt;.<br>**Then** se muestran &lt;&lt;Grupos (inicio: cantidad)&gt;&gt; en orden cronológico, con total &lt;&lt;Total&gt;&gt;.<br>**And** se incluyen grupos con cero y se excluyen registros fuera del período. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero.<br>RN: Para el seguimiento de los alumnos, las semanas se consideran de lunes a domingo y los meses corresponden a meses calendario. |
| Tipo de prueba/s | Sistema (primer ejemplo y el período 2026-12-11 a 2026-12-11), Unitaria, Integración (matriz completa en el nivel principal y variantes representativas en integración si corresponde) |
| Estado | Pendiente |
| Descripción del error | - |

| Desde | Hasta | Grupos (inicio: cantidad) | Total |
| --- | --- | --- | --- |
| 2026-06-11 | 2026-12-11 | 2026-06-08: 2; 2026-06-15: 2; 2026-06-22: 2; 2026-06-29: 3; 2026-07-06: 3; 2026-07-13: 0; 2026-07-20: 2; 2026-07-27: 4; 2026-08-03: 2; 2026-08-10: 0; 2026-08-17: 2; 2026-08-24: 1; 2026-08-31: 1; 2026-09-07: 0; 2026-09-14: 0; 2026-09-21: 0; 2026-09-28: 2; 2026-10-05: 2; 2026-10-12: 2; 2026-10-19: 2; 2026-10-26: 2; 2026-11-02: 2; 2026-11-09: 2; 2026-11-16: 2; 2026-11-23: 2; 2026-11-30: 5; 2026-12-07: 3 | 50 |
| 2026-06-11 | 2026-06-30 | 2026-06-08: 2; 2026-06-15: 2; 2026-06-22: 2; 2026-06-29: 1 | 7 |
| 2026-06-30 | 2026-07-01 | 2026-06-29: 2 | 2 |
| 2026-07-01 | 2026-07-31 | 2026-06-29: 2; 2026-07-06: 3; 2026-07-13: 0; 2026-07-20: 2; 2026-07-27: 2 | 9 |
| 2026-07-05 | 2026-07-06 | 2026-06-29: 1; 2026-07-06: 1 | 2 |
| 2026-07-06 | 2026-07-12 | 2026-07-06: 3 | 3 |
| 2026-07-13 | 2026-07-19 | 2026-07-13: 0 | 0 |
| 2026-07-31 | 2026-08-03 | 2026-07-27: 3; 2026-08-03: 1 | 4 |
| 2026-08-01 | 2026-08-31 | 2026-07-27: 2; 2026-08-03: 2; 2026-08-10: 0; 2026-08-17: 2; 2026-08-24: 1; 2026-08-31: 1 | 8 |
| 2026-08-31 | 2026-10-01 | 2026-08-31: 1; 2026-09-07: 0; 2026-09-14: 0; 2026-09-21: 0; 2026-09-28: 1 | 2 |
| 2026-09-01 | 2026-09-30 | 2026-08-31: 0; 2026-09-07: 0; 2026-09-14: 0; 2026-09-21: 0; 2026-09-28: 0 | 0 |
| 2026-10-01 | 2026-10-31 | 2026-09-28: 2; 2026-10-05: 2; 2026-10-12: 2; 2026-10-19: 2; 2026-10-26: 1 | 9 |
| 2026-10-31 | 2026-11-02 | 2026-10-26: 2; 2026-11-02: 1 | 3 |
| 2026-11-01 | 2026-11-30 | 2026-10-26: 1; 2026-11-02: 2; 2026-11-09: 2; 2026-11-16: 2; 2026-11-23: 2; 2026-11-30: 1 | 10 |
| 2026-11-11 | 2026-12-11 | 2026-11-09: 1; 2026-11-16: 2; 2026-11-23: 2; 2026-11-30: 5; 2026-12-07: 3 | 13 |
| 2026-12-01 | 2026-12-11 | 2026-11-30: 4; 2026-12-07: 3 | 7 |
| 2026-12-11 | 2026-12-11 | 2026-12-07: 2 | 2 |
| 2026-06-10 | 2026-06-10 | 2026-06-08: 0 | 0 |

| **SEG-ASIST-04** |  |
| --- | --- |
| Scenario Outline | Agrupar asistencias por mes |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta asistencias por mes desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt;.<br>**Then** se muestran &lt;&lt;Grupos (inicio: cantidad)&gt;&gt; en orden cronológico, con total &lt;&lt;Total&gt;&gt;.<br>**And** se incluyen grupos con cero y se excluyen registros fuera del período. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero.<br>RN: Para el seguimiento de los alumnos, las semanas se consideran de lunes a domingo y los meses corresponden a meses calendario. |
| Tipo de prueba/s | Sistema (primer ejemplo y el período 2026-12-11 a 2026-12-11), Unitaria, Integración (matriz completa en el nivel principal y variantes representativas en integración si corresponde) |
| Estado | Pendiente |
| Descripción del error | - |

| Desde | Hasta | Grupos (inicio: cantidad) | Total |
| --- | --- | --- | --- |
| 2026-06-11 | 2026-12-11 | 2026-06-01: 7; 2026-07-01: 9; 2026-08-01: 8; 2026-09-01: 0; 2026-10-01: 9; 2026-11-01: 10; 2026-12-01: 7 | 50 |
| 2026-06-11 | 2026-06-30 | 2026-06-01: 7 | 7 |
| 2026-06-30 | 2026-07-01 | 2026-06-01: 1; 2026-07-01: 1 | 2 |
| 2026-07-01 | 2026-07-31 | 2026-07-01: 9 | 9 |
| 2026-07-05 | 2026-07-06 | 2026-07-01: 2 | 2 |
| 2026-07-06 | 2026-07-12 | 2026-07-01: 3 | 3 |
| 2026-07-13 | 2026-07-19 | 2026-07-01: 0 | 0 |
| 2026-07-31 | 2026-08-03 | 2026-07-01: 1; 2026-08-01: 3 | 4 |
| 2026-08-01 | 2026-08-31 | 2026-08-01: 8 | 8 |
| 2026-08-31 | 2026-10-01 | 2026-08-01: 1; 2026-09-01: 0; 2026-10-01: 1 | 2 |
| 2026-09-01 | 2026-09-30 | 2026-09-01: 0 | 0 |
| 2026-10-01 | 2026-10-31 | 2026-10-01: 9 | 9 |
| 2026-10-31 | 2026-11-02 | 2026-10-01: 1; 2026-11-01: 2 | 3 |
| 2026-11-01 | 2026-11-30 | 2026-11-01: 10 | 10 |
| 2026-11-11 | 2026-12-11 | 2026-11-01: 6; 2026-12-01: 7 | 13 |
| 2026-12-01 | 2026-12-11 | 2026-12-01: 7 | 7 |
| 2026-12-11 | 2026-12-11 | 2026-12-01: 2 | 2 |
| 2026-06-10 | 2026-06-10 | 2026-06-01: 0 | 0 |

| **SEG-ASIST-05** |  |
| --- | --- |
| Scenario Outline | Informar ausencia de asistencias |
| Flujo | **Given** el alumno &lt;&lt;Alumno&gt;&gt; de los datos comunes.<br>**When** consulta asistencias para &lt;&lt;Período&gt;&gt; con agrupamiento &lt;&lt;Agrupamiento&gt;&gt;.<br>**Then** informa que no hay entrenamientos y muestra &lt;&lt;Resultado&gt;&gt;. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: Si no hay entrenamientos en el período, el sistema debe informarlo.<br>CA: El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero. |
| Tipo de prueba/s | Sistema (primer y segundo ejemplo), Integración (todos los ejemplos) |
| Estado | Pendiente |
| Descripción del error | - |

| Alumno | Período | Agrupamiento | Resultado |
| --- | --- | --- | --- |
| Alex | 2026-09-01 a 2026-09-30 | Ninguno | Lista vacía |
| Alex | 2026-09-01 a 2026-09-30 | Semana | Cinco grupos con 0 |
| Alex | 2026-09-01 a 2026-09-30 | Mes | Un grupo con 0 |
| Lucas | 2026-09-01 a 2026-09-30 | Ninguno | Lista vacía |
| Lucas | 2026-09-01 a 2026-09-30 | Semana | Cinco grupos con 0 |
| Lucas | 2026-09-01 a 2026-09-30 | Mes | Un grupo con 0 |

| **SEG-ASIST-06** |  |
| --- | --- |
| Scenario | Alternar agrupamiento, detalle y representación |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta desde 2026-06-11 hasta 2026-12-11 y alterna entre agrupamiento semanal y mensual.<br>**Then** la suma de cantidades es 50 en ambos casos.<br>**When** alterna entre lista y gráfica y abre el detalle de asistencias.<br>**Then** ambas representaciones muestran las mismas cantidades y el detalle contiene las fechas de E01–E50.<br>**And** al quitar el agrupamiento aparecen esas mismas fechas y se conserva el período. |
| HU asociadas | HU 11 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe listar las fechas en que el alumno realizó entrenamientos finalizados dentro del período.<br>CA: El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero.<br>CA: La cantidad de entrenamientos por semana o mes debe poder verse como lista o como gráfica. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Pendiente |
| Descripción del error | - |

## HU 12 — Consultar récord histórico por ejercicio

| **SEG-REC-01** |  |
| --- | --- |
| Scenario Outline | Consultar el récord de un ejercicio en todo el historial |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta el récord histórico de &lt;&lt;Ejercicio&gt;&gt;.<br>**Then** devuelve únicamente &lt;&lt;Registro ganador&gt;&gt;, con &lt;&lt;Peso × cantidad&gt;&gt; y fecha &lt;&lt;Fecha&gt;&gt;.<br>**And** no considera registros ajenos ni el entrenamiento en curso. |
| HU asociadas | HU 12 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe mostrar la mejor serie de todo el historial (cantidad, peso y fecha).<br>CA: Para ejercicios con peso, la mejor serie es la de mayor peso y, si empatan, la de mayor cantidad. Para ejercicios sin peso, la de mayor cantidad.<br>CA: Si hay empate total, el sistema debe mostrar la más antigua.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Sistema (Press de banca y Dominadas), Unitaria (todos los ejemplos), Integración (Press de banca y Dominadas) |
| Estado | Pendiente |
| Descripción del error | - |

| Ejercicio | Registro ganador | Peso × cantidad | Fecha |
| --- | --- | --- | --- |
| Press de banca | E35 | 100 × 8 | 2026-11-02 |
| Dominadas | E28 | ausente × 15 | 2026-10-11 |
| Sentadilla | E01 | 45 × 8 | 2026-06-11 |

| **SEG-REC-02** |  |
| --- | --- |
| Scenario Outline | Informar que no existe récord |
| Flujo | **Given** los datos comunes.<br>**When** consulta el récord de &lt;&lt;Alumno&gt;&gt; para &lt;&lt;Ejercicio&gt;&gt;.<br>**Then** informa que no hay récord ni devuelve una marca ficticia. |
| HU asociadas | HU 12 |
| Criterios de aceptación y reglas de negocio | CA: Si el alumno nunca realizó el ejercicio, el sistema debe informarlo. |
| Tipo de prueba/s | Sistema (primer y segundo ejemplo), Integración (todos los ejemplos) |
| Estado | Pendiente |
| Descripción del error | - |

| Alumno | Ejercicio |
| --- | --- |
| Pedro | Press de banca |
| Lucas | Press de banca |
| Alex | Press militar |
| Pedro | Dominadas |

## HU 13 — Consultar evolución por ejercicio

| **SEG-EVO-01** |  |
| --- | --- |
| Scenario Outline | Inicializar período y agrupamiento de evolución |
| Flujo | **Given** la fecha actual &lt;&lt;Hoy&gt;&gt;.<br>**When** el usuario abre la consulta.<br>**Then** se muestran las fechas &lt;&lt;Desde&gt;&gt; y &lt;&lt;Hasta&gt;&gt; y el agrupamiento predeterminado es ninguno. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: La fecha hasta es por defecto la fecha actual y la fecha desde es por defecto 6 meses antes de la fecha actual.<br>CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso. |
| Tipo de prueba/s | Sistema (primer ejemplo, con fecha de referencia; si se ejecuta otro día, ajustar al día actual), Unitaria del cálculo de fechas (todos los ejemplos, con reloj controlado) |
| Estado | Pendiente |
| Descripción del error | - |

| Hoy | Desde | Hasta |
| --- | --- | --- |
| 2026-12-11 | 2026-06-11 | 2026-12-11 |
| 2026-08-31 | 2026-02-28 | 2026-08-31 |
| 2024-08-31 | 2024-02-29 | 2024-08-31 |
| 2026-01-01 | 2025-07-01 | 2026-01-01 |

| **SEG-EVO-02** |  |
| --- | --- |
| Scenario Outline | Consultar evolución sin agrupamiento |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta la evolución de &lt;&lt;Ejercicio&gt;&gt; desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt; sin agrupamiento.<br>**Then** obtiene &lt;&lt;Marcas esperadas&gt;&gt; en orden cronológico, con fecha real, peso y cantidad de la tabla de referencia, y &lt;&lt;Cantidad&gt;&gt; marcas.<br>**And** no incluye ejercicios distintos, entrenamientos ajenos, en curso ni fuera del período.<br>**And** se conserva una marca por entrenamiento. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso.<br>CA: Las semanas se cuentan de lunes a domingo y los meses corresponden a meses calendario. Solo se muestran las semanas o los meses con al menos un entrenamiento registrado que incluya el ejercicio.<br>RN: Para el seguimiento de los alumnos, las semanas se consideran de lunes a domingo y los meses corresponden a meses calendario.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Ejercicio | Desde | Hasta | Marcas esperadas | Cantidad |
| --- | --- | --- | --- | --- |
| Press de banca | 2026-06-11 | 2026-12-11 | E01, E02, E03, E04, E05, E06, E07, E08, E10, E11, E12, E13, E14, E15, E17, E18, E19, E20, E21, E22, E24, E25, E26, E27, E28, E29, E30, E31, E33, E34, E35, E36, E37, E38, E39, E40, E41, E42, E44, E45, E46, E47, E48, E49, E50 | 45 |
| Press de banca | 2026-06-11 | 2026-06-30 | E01, E02, E03, E04, E05, E06, E07 | 7 |
| Press de banca | 2026-06-30 | 2026-07-01 | E07, E08 | 2 |
| Press de banca | 2026-07-01 | 2026-07-31 | E08, E10, E11, E12, E13, E14, E15 | 7 |
| Press de banca | 2026-07-05 | 2026-07-06 | E10 | 1 |
| Press de banca | 2026-07-06 | 2026-07-12 | E10, E11, E12 | 3 |
| Press de banca | 2026-07-13 | 2026-07-19 | Ninguno | 0 |
| Press de banca | 2026-07-31 | 2026-08-03 | E17, E18, E19 | 3 |
| Press de banca | 2026-08-01 | 2026-08-31 | E17, E18, E19, E20, E21, E22, E24 | 7 |
| Press de banca | 2026-08-31 | 2026-10-01 | E24, E25 | 2 |
| Press de banca | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Press de banca | 2026-10-01 | 2026-10-31 | E25, E26, E27, E28, E29, E30, E31, E33 | 8 |
| Press de banca | 2026-10-31 | 2026-11-02 | E33, E34, E35 | 3 |
| Press de banca | 2026-11-01 | 2026-11-30 | E34, E35, E36, E37, E38, E39, E40, E41, E42 | 9 |
| Press de banca | 2026-11-11 | 2026-12-11 | E38, E39, E40, E41, E42, E44, E45, E46, E47, E48, E49, E50 | 12 |
| Press de banca | 2026-12-01 | 2026-12-11 | E44, E45, E46, E47, E48, E49, E50 | 7 |
| Press de banca | 2026-12-11 | 2026-12-11 | E49, E50 | 2 |
| Press de banca | 2026-06-10 | 2026-06-10 | Ninguno | 0 |
| Dominadas | 2026-06-11 | 2026-12-11 | E01, E04, E12, E13, E23, E28, E35, E43, E50 | 9 |
| Dominadas | 2026-07-01 | 2026-07-31 | E12, E13 | 2 |
| Dominadas | 2026-08-01 | 2026-08-31 | E23 | 1 |
| Dominadas | 2026-08-31 | 2026-10-01 | Ninguno | 0 |
| Dominadas | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Dominadas | 2026-10-01 | 2026-10-31 | E28 | 1 |
| Dominadas | 2026-11-01 | 2026-11-30 | E35, E43 | 2 |
| Dominadas | 2026-12-11 | 2026-12-11 | E50 | 1 |

| **SEG-EVO-03** |  |
| --- | --- |
| Scenario Outline | Consultar evolución por semana |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta la evolución de &lt;&lt;Ejercicio&gt;&gt; desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt; por semana.<br>**Then** obtiene &lt;&lt;Marcas esperadas&gt;&gt; en orden cronológico, con fecha real, peso y cantidad de la tabla de referencia, y &lt;&lt;Cantidad&gt;&gt; marcas.<br>**And** no incluye ejercicios distintos, entrenamientos ajenos, en curso ni fuera del período.<br>**And** se excluyen los grupos sin registros del ejercicio. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso.<br>CA: Las semanas se cuentan de lunes a domingo y los meses corresponden a meses calendario. Solo se muestran las semanas o los meses con al menos un entrenamiento registrado que incluya el ejercicio.<br>RN: Para el seguimiento de los alumnos, las semanas se consideran de lunes a domingo y los meses corresponden a meses calendario.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Ejercicio | Desde | Hasta | Marcas esperadas | Cantidad |
| --- | --- | --- | --- | --- |
| Press de banca | 2026-06-11 | 2026-12-11 | 2026-06-08: E02; 2026-06-15: E04; 2026-06-22: E06; 2026-06-29: E08; 2026-07-06: E12; 2026-07-20: E13; 2026-07-27: E18; 2026-08-03: E19; 2026-08-17: E22; 2026-08-31: E24; 2026-09-28: E26; 2026-10-05: E27; 2026-10-12: E29; 2026-10-19: E31; 2026-10-26: E34; 2026-11-02: E35; 2026-11-09: E38; 2026-11-16: E39; 2026-11-23: E41; 2026-11-30: E47; 2026-12-07: E49 | 21 |
| Press de banca | 2026-06-11 | 2026-06-30 | 2026-06-08: E02; 2026-06-15: E04; 2026-06-22: E06; 2026-06-29: E07 | 4 |
| Press de banca | 2026-06-30 | 2026-07-01 | 2026-06-29: E08 | 1 |
| Press de banca | 2026-07-01 | 2026-07-31 | 2026-06-29: E08; 2026-07-06: E12; 2026-07-20: E13; 2026-07-27: E15 | 4 |
| Press de banca | 2026-07-05 | 2026-07-06 | 2026-07-06: E10 | 1 |
| Press de banca | 2026-07-06 | 2026-07-12 | 2026-07-06: E12 | 1 |
| Press de banca | 2026-07-13 | 2026-07-19 | Ninguno | 0 |
| Press de banca | 2026-07-31 | 2026-08-03 | 2026-07-27: E18; 2026-08-03: E19 | 2 |
| Press de banca | 2026-08-01 | 2026-08-31 | 2026-07-27: E18; 2026-08-03: E19; 2026-08-17: E22; 2026-08-31: E24 | 4 |
| Press de banca | 2026-08-31 | 2026-10-01 | 2026-08-31: E24; 2026-09-28: E25 | 2 |
| Press de banca | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Press de banca | 2026-10-01 | 2026-10-31 | 2026-09-28: E26; 2026-10-05: E27; 2026-10-12: E29; 2026-10-19: E31; 2026-10-26: E33 | 5 |
| Press de banca | 2026-10-31 | 2026-11-02 | 2026-10-26: E34; 2026-11-02: E35 | 2 |
| Press de banca | 2026-11-01 | 2026-11-30 | 2026-10-26: E34; 2026-11-02: E35; 2026-11-09: E38; 2026-11-16: E39; 2026-11-23: E41 | 5 |
| Press de banca | 2026-11-11 | 2026-12-11 | 2026-11-09: E38; 2026-11-16: E39; 2026-11-23: E41; 2026-11-30: E47; 2026-12-07: E49 | 5 |
| Press de banca | 2026-12-01 | 2026-12-11 | 2026-11-30: E47; 2026-12-07: E49 | 2 |
| Press de banca | 2026-12-11 | 2026-12-11 | 2026-12-07: E49 | 1 |
| Press de banca | 2026-06-10 | 2026-06-10 | Ninguno | 0 |
| Dominadas | 2026-06-11 | 2026-12-11 | 2026-06-08: E01; 2026-06-15: E04; 2026-07-06: E12; 2026-07-20: E13; 2026-08-24: E23; 2026-10-05: E28; 2026-11-02: E35; 2026-11-30: E43; 2026-12-07: E50 | 9 |
| Dominadas | 2026-07-01 | 2026-07-31 | 2026-07-06: E12; 2026-07-20: E13 | 2 |
| Dominadas | 2026-08-01 | 2026-08-31 | 2026-08-24: E23 | 1 |
| Dominadas | 2026-08-31 | 2026-10-01 | Ninguno | 0 |
| Dominadas | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Dominadas | 2026-10-01 | 2026-10-31 | 2026-10-05: E28 | 1 |
| Dominadas | 2026-11-01 | 2026-11-30 | 2026-11-02: E35; 2026-11-30: E43 | 2 |
| Dominadas | 2026-12-11 | 2026-12-11 | 2026-12-07: E50 | 1 |

| **SEG-EVO-04** |  |
| --- | --- |
| Scenario Outline | Consultar evolución por mes |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta la evolución de &lt;&lt;Ejercicio&gt;&gt; desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt; por mes.<br>**Then** obtiene &lt;&lt;Marcas esperadas&gt;&gt; en orden cronológico, con fecha real, peso y cantidad de la tabla de referencia, y &lt;&lt;Cantidad&gt;&gt; marcas.<br>**And** no incluye ejercicios distintos, entrenamientos ajenos, en curso ni fuera del período.<br>**And** se excluyen los grupos sin registros del ejercicio. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso.<br>CA: Las semanas se cuentan de lunes a domingo y los meses corresponden a meses calendario. Solo se muestran las semanas o los meses con al menos un entrenamiento registrado que incluya el ejercicio.<br>RN: Para el seguimiento de los alumnos, las semanas se consideran de lunes a domingo y los meses corresponden a meses calendario.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Ejercicio | Desde | Hasta | Marcas esperadas | Cantidad |
| --- | --- | --- | --- | --- |
| Press de banca | 2026-06-11 | 2026-12-11 | 2026-06-01: E06; 2026-07-01: E12; 2026-08-01: E24; 2026-10-01: E33; 2026-11-01: E35; 2026-12-01: E49 | 6 |
| Press de banca | 2026-06-11 | 2026-06-30 | 2026-06-01: E06 | 1 |
| Press de banca | 2026-06-30 | 2026-07-01 | 2026-06-01: E07; 2026-07-01: E08 | 2 |
| Press de banca | 2026-07-01 | 2026-07-31 | 2026-07-01: E12 | 1 |
| Press de banca | 2026-07-05 | 2026-07-06 | 2026-07-01: E10 | 1 |
| Press de banca | 2026-07-06 | 2026-07-12 | 2026-07-01: E12 | 1 |
| Press de banca | 2026-07-13 | 2026-07-19 | Ninguno | 0 |
| Press de banca | 2026-07-31 | 2026-08-03 | 2026-08-01: E19 | 1 |
| Press de banca | 2026-08-01 | 2026-08-31 | 2026-08-01: E24 | 1 |
| Press de banca | 2026-08-31 | 2026-10-01 | 2026-08-01: E24; 2026-10-01: E25 | 2 |
| Press de banca | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Press de banca | 2026-10-01 | 2026-10-31 | 2026-10-01: E33 | 1 |
| Press de banca | 2026-10-31 | 2026-11-02 | 2026-10-01: E33; 2026-11-01: E35 | 2 |
| Press de banca | 2026-11-01 | 2026-11-30 | 2026-11-01: E35 | 1 |
| Press de banca | 2026-11-11 | 2026-12-11 | 2026-11-01: E41; 2026-12-01: E49 | 2 |
| Press de banca | 2026-12-01 | 2026-12-11 | 2026-12-01: E49 | 1 |
| Press de banca | 2026-12-11 | 2026-12-11 | 2026-12-01: E49 | 1 |
| Press de banca | 2026-06-10 | 2026-06-10 | Ninguno | 0 |
| Dominadas | 2026-06-11 | 2026-12-11 | 2026-06-01: E04; 2026-07-01: E12; 2026-08-01: E23; 2026-10-01: E28; 2026-11-01: E35; 2026-12-01: E50 | 6 |
| Dominadas | 2026-07-01 | 2026-07-31 | 2026-07-01: E12 | 1 |
| Dominadas | 2026-08-01 | 2026-08-31 | 2026-08-01: E23 | 1 |
| Dominadas | 2026-08-31 | 2026-10-01 | Ninguno | 0 |
| Dominadas | 2026-09-01 | 2026-09-30 | Ninguno | 0 |
| Dominadas | 2026-10-01 | 2026-10-31 | 2026-10-01: E28 | 1 |
| Dominadas | 2026-11-01 | 2026-11-30 | 2026-11-01: E35 | 1 |
| Dominadas | 2026-12-11 | 2026-12-11 | 2026-12-01: E50 | 1 |

| **SEG-EVO-05** |  |
| --- | --- |
| Scenario Outline | Mostrar la primera y última mejor serie del período |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta &lt;&lt;Ejercicio&gt;&gt; desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt; sin agrupar, por semana y por mes.<br>**Then** en las tres modalidades muestra &lt;&lt;Primera marca&gt;&gt; y &lt;&lt;Última marca&gt;&gt; con fecha, peso y cantidad originales.<br>**And** si hay una sola marca se muestra en ambos extremos; si no hay registros no se muestran extremos. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe mostrar la variación entre la primera y la última mejor serie del período.<br>RN: La mejor serie de un ejercicio se determina así: Si al menos una de las series comparadas tiene peso mayor que cero, la mejor es la de mayor peso. A igual peso, se elige la de mayor cantidad. Si todas tienen peso cero o carecen de peso registrado, se elige la de mayor cantidad. Ante igual desempeño, se elige la serie del entrenamiento con la fecha y hora más antiguas. Si varias series empatadas comparten esa fecha y hora, cualquiera de ellas es válida.<br>RN: El récord de un ejercicio es su mejor serie considerando todo el historial del alumno: la evolución se calcula como la mejor serie de cada entrenamiento dentro del período indicado. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Ejercicio | Desde | Hasta | Primera marca | Última marca |
| --- | --- | --- | --- | --- |
| Press de banca | 2026-06-11 | 2026-12-11 | E01 (60 × 6) | E50 (90 × 9) |
| Press de banca | 2026-06-11 | 2026-06-30 | E01 (60 × 6) | E07 (57.5 × 12) |
| Press de banca | 2026-07-01 | 2026-07-31 | E08 (62.5 × 8) | E15 (67.5 × 5) |
| Press de banca | 2026-07-13 | 2026-07-19 | No aplica | No aplica |
| Press de banca | 2026-08-01 | 2026-08-31 | E17 (70 × 7) | E24 (72.5 × 9) |
| Press de banca | 2026-09-01 | 2026-09-30 | No aplica | No aplica |
| Press de banca | 2026-10-01 | 2026-10-31 | E25 (75 × 5) | E33 (80 × 8) |
| Press de banca | 2026-11-01 | 2026-11-30 | E34 (80 × 9) | E42 (80 × 12) |
| Press de banca | 2026-11-11 | 2026-12-11 | E38 (82.5 × 8) | E50 (90 × 9) |
| Press de banca | 2026-12-11 | 2026-12-11 | E49 (95 × 5) | E50 (90 × 9) |
| Dominadas | 2026-06-11 | 2026-12-11 | E01 (0 × 8) | E50 (ausente × 13) |
| Dominadas | 2026-06-11 | 2026-06-30 | E01 (0 × 8) | E04 (ausente × 9) |
| Dominadas | 2026-07-01 | 2026-07-31 | E12 (ausente × 12) | E13 (0 × 12) |
| Dominadas | 2026-07-13 | 2026-07-19 | No aplica | No aplica |
| Dominadas | 2026-08-01 | 2026-08-31 | E23 (0 × 14) | E23 (0 × 14) |
| Dominadas | 2026-09-01 | 2026-09-30 | No aplica | No aplica |
| Dominadas | 2026-10-01 | 2026-10-31 | E28 (ausente × 15) | E28 (ausente × 15) |
| Dominadas | 2026-11-01 | 2026-11-30 | E35 (0 × 15) | E43 (0 × 12) |
| Dominadas | 2026-11-11 | 2026-12-11 | E43 (0 × 12) | E50 (ausente × 13) |
| Dominadas | 2026-12-11 | 2026-12-11 | E50 (ausente × 13) | E50 (ausente × 13) |

| **SEG-EVO-06** |  |
| --- | --- |
| Scenario Outline | Informar ausencia de registros del ejercicio |
| Flujo | **Given** los datos comunes.<br>**When** consulta la evolución de &lt;&lt;Alumno&gt;&gt; para &lt;&lt;Ejercicio&gt;&gt; desde &lt;&lt;Desde&gt;&gt; hasta &lt;&lt;Hasta&gt;&gt; en las tres modalidades.<br>**Then** informa que no hay registros ni muestra marcas, grupos o extremos. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: Si no hay registros en el período, el sistema debe informarlo.<br>CA: Las semanas se cuentan de lunes a domingo y los meses corresponden a meses calendario. Solo se muestran las semanas o los meses con al menos un entrenamiento registrado que incluya el ejercicio. |
| Tipo de prueba/s | Sistema (primer y segundo ejemplo), Integración (todos los ejemplos) |
| Estado | Pendiente |
| Descripción del error | - |

| Alumno | Ejercicio | Desde | Hasta |
| --- | --- | --- | --- |
| Pedro | Press de banca | 2026-06-11 | 2026-12-11 |
| Lucas | Press de banca | 2026-06-11 | 2026-12-11 |
| Alex | Press militar | 2026-06-11 | 2026-12-11 |
| Alex | Press de banca | 2026-09-01 | 2026-09-30 |
| Alex | Press de banca | 2026-07-13 | 2026-07-19 |
| Alex | Dominadas | 2026-12-01 | 2026-12-07 |

| **SEG-EVO-07** |  |
| --- | --- |
| Scenario | Alternar lista, gráfica y agrupamiento conservando la consulta |
| Flujo | **Given** Alex con los datos comunes.<br>**When** consulta Press de banca desde 2026-06-11 hasta 2026-12-11.<br>**Then** muestra 45 marcas sin agrupamiento.<br>**When** cambia a semana y luego a mes.<br>**Then** muestra 21 marcas semanales y 6 mensuales, respectivamente.<br>**When** alterna entre lista y gráfica.<br>**Then** se representan las mismas fechas, pesos y cantidades del agrupamiento vigente.<br>**And** conserva el alumno, ejercicio, período y los extremos E01 y E50. |
| HU asociadas | HU 13 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico con su fecha, cantidad y peso.<br>CA: El sistema debe mostrar la variación entre la primera y la última mejor serie del período.<br>CA: Las mejores series resultantes de la consulta de evolución deben poder visualizarse en formato de lista o de gráfico. |
| Tipo de prueba/s | Sistema |
| Estado | Pendiente |
| Descripción del error | - |
