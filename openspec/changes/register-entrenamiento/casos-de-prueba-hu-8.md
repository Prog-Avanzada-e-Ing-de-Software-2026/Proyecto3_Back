# Casos de prueba de HU 8

Los identificadores ENTR-REG-* vinculan los escenarios con los nombres de pruebas en Vitest. Los estados de la matriz indican el nivel automatizado. [Historia de usuario](../../../docs/dominio/User%20Stories.md) · [Reglas de negocio](../../../docs/dominio/Reglas%20de%20negocio.md) · [Acuerdo de testing](../../../docs/agreements/testing.md) · [Contrato de registro](specs/entrenamientos/spec.md)

Preparar datos independientes por ejemplo. Usar un Alumno activo, sesión válida y permiso de registro salvo que el caso indique otra condición. En los casos de fecha fijar el reloj del servidor. Para Sistema, usar el formulario del frontend con el backend integrado. Para Integración, usar NestJS y PostgreSQL 18 con Testcontainers para verificar lecturas y escrituras, y reutilizar S3Mock para comprobar la descarga de imágenes. En rechazos de registro, comparar las filas de entrenamiento, ejercicios realizados y series antes y después de la solicitud.

El formulario mantiene la carga en curso, incluida la selección de día y semana. El backend registra el agregado completo cuando el Alumno finaliza. La guía de arquitectura conserva una descripción anterior de día, semana y entrenamiento en curso. Para estos casos se sigue el diseño vigente de HU 8 y se deja trazada la discrepancia. [Diseño de registro](design.md) · [Modelo sin día ni semana](../remove-entrenamiento-week-day/specs/entrenamientos/spec.md)

La suite de integración cubre el contrato HTTP, la consulta de la guía, el catálogo y la última carga, la descarga de fotos y el guardado y rollback contra PostgreSQL. Las unitarias cubren el perfil, la construcción del agregado, las series y el cálculo de la fecha argentina. [Integración](../../../test/integration/entrenamientos.spec.ts) · [Alumno](../../../src/modules/alumnos/domain/entities/alumno.entity.spec.ts) · [Factory](../../../src/modules/entrenamientos/domain/factories/entrenamiento.factory.spec.ts) · [Serie](../../../src/modules/entrenamientos/domain/value-objects/serie.vo.spec.ts) · [Caso de uso](../../../src/modules/entrenamientos/application/use-cases/create-entrenamiento.use-case.spec.ts)

## Casos

| ENTR-REG-01 | |
| --- | --- |
| **Scenario Outline** | Registrar como alumno activo |
| Flujo | **Given** un Alumno activo &lt;asignación&gt; con un plan vigente y una sesión válida.<br>**When** finaliza un entrenamiento con un ejercicio y una serie válidos.<br>**Then** el sistema confirma el registro y guarda el entrenamiento a nombre del Alumno de la sesión, asociado a su plan. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir registrar entrenamientos solo a alumnos activos.<br>RN: Un alumno sin profesor asignado puede seguir consultando su plan y entrenando. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Asignación |
| --- |
| Con profesor asignado |
| Sin profesor asignado |

| ENTR-REG-02 | |
| --- | --- |
| **Scenario Outline** | Rechazar solicitudes sin acceso de registro |
| Flujo | **Given** una carga válida para un alumno con plan vigente y &lt;solicitante&gt;.<br>**When** se intenta registrar el entrenamiento.<br>**Then** se rechaza por &lt;motivo&gt; y no se guardan entrenamiento, ejercicios ni series. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir registrar entrenamientos solo a alumnos activos.<br>RN: Un profesor o alumno dado de baja no puede acceder a la aplicación. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Solicitante | Motivo |
| --- | --- |
| Una petición sin sesión o con una sesión inválida | Falta de autenticación |
| Un Profesor activo| Falta de perfil de Alumno |
| Un Alumno dado de baja| Falta de perfil activo |

| ENTR-REG-03 | |
| --- | --- |
| **Scenario Outline** | Asignar la fecha actual y el plan vigente al finalizar |
| Flujo | **Given** un Alumno activo cuyo plan A termina el 2 de diciembre de 2026 y cuyo plan B empieza el 3 de diciembre de 2026.<br>**And** el reloj del servidor está fijado en &lt;instante&gt;, expresado en la hora de Argentina.<br>**When** el Alumno abre el formulario y finaliza con ejercicios y series válidos.<br>**Then** el registro conserva el instante de finalización y queda asociado a &lt;plan&gt;, vigente en ese instante.<br>**And** el formulario no ofrece un campo para editar la fecha y la confirmación identifica el entrenamiento, su fecha y el plan asociado. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe asignar al entrenamiento la fecha actual, sin permitir modificarla.<br>CA: Si el alumno tiene un plan vigente, el sistema debe asociar el entrenamiento a ese plan y permitir seleccionar un día y una semana como guía durante su registro, sin conservar dicha selección en el entrenamiento finalizado.<br>RN: Un entrenamiento se asocia al plan vigente del alumno, que sirve como guía y no condiciona los ejercicios que debe realizar. El alumno puede tomar como referencia cualquier día y semana del plan, omitir ejercicios planificados y realizar cualquier otro ejercicio del catálogo.<br>RN: La fecha con que se registra un entrenamiento es siempre la actual, sin carga retroactiva. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Instante en Argentina (UTC−03:00) | Plan |
| --- | --- |
| 2026-12-02 23:59:59 | A |
| 2026-12-03 00:00:00 | B |

| ENTR-REG-05 | |
| --- | --- |
| **Scenario** | Cambiar la guía por día y semana sin guardarla |
| Flujo | **Given** un Alumno con un plan vigente que tiene dos días con fuerza distinta, movilidad y core comunes, y cuatro semanas cuyas dos primeras prescripciones son diferentes.<br>**When** selecciona el primer día y la primera semana, cambia solo de día y luego cambia solo de semana.<br>**Then** al cambiar de día se mantiene movilidad y core y cambia el bloque de fuerza al del día elegido.<br>**And** al cambiar de semana se mantiene el día y se muestran los valores de la prescripción elegida, incluida cantidad objetivo, series, RIR y descanso.<br>**When** finaliza con una carga válida y vuelve a abrir su detalle.<br>**Then** se conserva la asociación al plan y los datos realizados, sin guardar día ni semana como datos del entrenamiento. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: Si el alumno tiene un plan vigente, el sistema debe asociar el entrenamiento a ese plan y permitir seleccionar un día y una semana como guía durante su registro, sin conservar dicha selección en el entrenamiento finalizado.<br>CA: El sistema debe ofrecer como guía los ejercicios del día elegido (movilidad, core y fuerza) con la prescripción de la semana correspondiente.<br>RN: Un entrenamiento se asocia al plan vigente del alumno, que sirve como guía y no condiciona los ejercicios que debe realizar. El alumno puede tomar como referencia cualquier día y semana del plan, omitir ejercicios planificados y realizar cualquier otro ejercicio del catálogo. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-06 | |
| --- | --- |
| **Scenario** | Resolver el plan al finalizar si cambió desde la carga |
| Flujo | **Given** un Alumno que empezó a cargar con el plan A como guía y, al finalizar, tiene el plan B como único plan vigente.<br>**And** la carga contiene un ejercicio del catálogo presente en A y ausente en B.<br>**When** finaliza con series válidas.<br>**Then** el entrenamiento queda asociado a B y conserva el ejercicio y las series cargados, con el instante del servidor al finalizar y sin día ni semana. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe asignar al entrenamiento la fecha actual, sin permitir modificarla.<br>CA: Si el alumno tiene un plan vigente, el sistema debe asociar el entrenamiento a ese plan y permitir seleccionar un día y una semana como guía durante su registro, sin conservar dicha selección en el entrenamiento finalizado.<br>CA: El sistema debe permitir registrar cualquier ejercicio del catálogo, esté o no en el plan.<br>CA: No debe exigirse que se registren todos los ejercicios del día.<br>RN: Un entrenamiento se asocia al plan vigente del alumno, que sirve como guía y no condiciona los ejercicios que debe realizar. El alumno puede tomar como referencia cualquier día y semana del plan, omitir ejercicios planificados y realizar cualquier otro ejercicio del catálogo.<br>RN: La fecha con que se registra un entrenamiento es siempre la actual, sin carga retroactiva. |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| ENTR-REG-07 | |
| --- | --- |
| **Scenario Outline** | Impedir el registro sin un plan vigente propio |
| Flujo | **Given** un Alumno activo con &lt;situación&gt;.<br>**When** abre el registro en ese estado o, si ya tenía la carga abierta, intenta finalizarla con ejercicios y series válidos.<br>**Then** el sistema informa que el Alumno no tiene un plan vigente y no guarda el entrenamiento. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: Si el alumno no tiene plan vigente, el sistema no debe permitir registrar el entrenamiento.<br>RN: No se puede registrar entrenamientos si el alumno no tiene plan vigente. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Situación |
| --- |
| Ningún plan propio |
| Un plan finalizado y otro futuro |
| Un plan propio eliminado y otro alumno con un plan vigente |
| Un plan válido al empezar que dejó de estar vigente antes de finalizar, sin reemplazo |

| ENTR-REG-08 | |
| --- | --- |
| **Scenario Outline** | Registrar únicamente los ejercicios realizados |
| Flujo | **Given** una guía con ejercicios de movilidad, core y fuerza y un ejercicio disponible en el catálogo que no pertenece al plan.<br>**When** el Alumno finaliza con &lt;selección&gt; y series válidas.<br>**Then** se registran exactamente los ejercicios y series cargados y se mantiene la asociación al plan vigente. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir registrar cualquier ejercicio del catálogo, esté o no en el plan.<br>CA: No debe exigirse que se registren todos los ejercicios del día.<br>RN: Un entrenamiento se asocia al plan vigente del alumno, que sirve como guía y no condiciona los ejercicios que debe realizar. El alumno puede tomar como referencia cualquier día y semana del plan, omitir ejercicios planificados y realizar cualquier otro ejercicio del catálogo. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Selección |
| --- |
| Un ejercicio de la guía y otro fuera del plan, dejando sin realizar varios ejercicios del día |
| Solo el ejercicio fuera del plan, sin realizar ninguno de la guía |

| ENTR-REG-09 | |
| --- | --- |
| **Scenario Outline** | Rechazar ejercicios que ya no están disponibles |
| Flujo | **Given** una carga con un ejercicio válido y otro &lt;estado&gt;, ambos con series válidas.<br>**When** el Alumno solicita finalizar.<br>**Then** se informa que el segundo ejercicio no está disponible y no se guarda ningún dato de la carga. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir registrar cualquier ejercicio del catálogo, esté o no en el plan.|
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Estado |
| --- |
| Inexistente |
| Eliminado antes de finalizar |

| ENTR-REG-10 | |
| --- | --- |
| **Scenario** | Impedir agregar dos veces un ejercicio desde el formulario |
| Flujo | **Given** un Alumno que agregó un ejercicio desde la guía y puede encontrar el mismo ejercicio en el catálogo.<br>**When** intenta agregarlo desde el catálogo.<br>**Then** el ejercicio figura una sola vez en el entrenamiento en curso. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema no debe permitir repetir un ejercicio dentro del mismo entrenamiento.<br>RN: Un ejercicio no se puede repetir dentro del mismo entrenamiento. |
| Tipo de prueba/s | Sistema |
| Estado | Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-10B | |
| --- | --- |
| **Scenario** | Rechazar un registro con el mismo ejercicio dos veces |
| Flujo | **Given** una solicitud con dos ítems que comparten el identificador de un ejercicio y tienen series válidas.<br>**When** se intenta registrar el entrenamiento.<br>**Then** el sistema rechaza el registro por ejercicio repetido.<br>**And** no se guardan filas de entrenamiento, ejercicios ni series de la solicitud. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema no debe permitir repetir un ejercicio dentro del mismo entrenamiento.<br>RN: Un ejercicio no se puede repetir dentro del mismo entrenamiento. |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| ENTR-REG-11 | |
| --- | --- |
| **Scenario** | Conservar series válidas y distinguir cero de ausencia de peso |
| Flujo | **Given** un Alumno cargando dos ejercicios en el formulario.<br>**When** registra en el primero una serie con cantidad 1, y en el segundo varias series con peso vacío, cero y positivo con decimales, finaliza y abre el detalle.<br>**Then** el detalle conserva todas las cantidades y pesos, en el ejercicio y orden cargados.<br>**And** el peso cero se muestra como cero y el peso sin completar se muestra como ausente.<br>**And** en la integración, tanto el peso omitido como el peso nulo se recuperan como nulos. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir cargar, por ejercicio, una o más series con cantidad (mayor o igual a 1) y peso opcional (mayor o igual a 0).<br>RN: Una serie debe tener cantidad ≥ 1 y peso ≥ 0 (o ausente). |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-12 | |
| --- | --- |
| **Scenario Outline** | Rechazar valores inválidos en una serie |
| Flujo | **Given** una carga con una serie válida y otra con &lt;valor inválido&gt;.<br>**When** se construye la Serie o se intenta finalizar por la API con el valor serializable.<br>**Then** el valor se rechaza y la API no guarda siquiera la serie válida. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir cargar, por ejercicio, una o más series con cantidad (mayor o igual a 1) y peso opcional (mayor o igual a 0).<br>RN: Una serie debe tener cantidad ≥ 1 y peso ≥ 0 (o ausente). |
| Tipo de prueba/s | Unitaria, Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Valor inválido |
| --- |
| Cantidad 0 o negativa |
| Cantidad fraccionaria |
| Peso negativo |
| Cantidad o peso numérico enviado como texto, para el contrato HTTP |
| Cantidad o peso no finitos, solo para el VO |

| ENTR-REG-14 | |
| --- | --- |
| **Scenario** | Corregir y completar el entrenamiento antes de finalizar |
| Flujo | **Given** un Alumno con una carga en curso que incluye dos ejercicios y una serie inicial.<br>**When** modifica la cantidad y el peso de esa serie, agrega otra, quita un ejercicio y lo reemplaza por uno distinto.<br>**Then** el formulario muestra el resultado de las correcciones y el historial aún no contiene el entrenamiento en curso.<br>**When** finaliza y abre el detalle.<br>**Then** historial y detalle reflejan únicamente el registro confirmado con los datos finales y última carga refleja las series finales de los ejercicios realizados.<br>**And** el entrenamiento finalizado no admite modificaciones ni eliminación. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir corregir o completar series y ejercicios mientras el entrenamiento esté en curso.<br>RN: Un entrenamiento registrado no puede ser modificado ni eliminado.|
| Tipo de prueba/s | Sistema |
| Estado | Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-15 | |
| --- | --- |
| **Scenario** | Mostrar la última carga propia al agregar un ejercicio |
| Flujo | **Given** dos ejecuciones previas del Alumno para un ejercicio con series distintas, una ejecución posterior de otro Alumno para ese mismo ejercicio y un segundo ejercicio sin historial propio.<br>**When** agrega esos ejercicios a la carga, desde la guía o el catálogo.<br>**Then** para el primero se muestra la fecha y todas las series de la ejecución propia más reciente, incluso si usó menos peso.<br>**And** para el segundo se indica que no hay una carga previa, sin heredar la del primero ni la de otro Alumno. |
| HU asociadas | HU 8, HU 10 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe mostrar la última carga usada en un ejercicio al agregarlo al entrenamiento. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-16 | |
| --- | --- |
| **Scenario Outline** | Finalizar con comentario y sin él |
| Flujo | **Given** un Alumno con ejercicios y series válidos y &lt;comentario&gt;.<br>**When** finaliza y abre el detalle del entrenamiento.<br>**Then** el registro se confirma y el detalle &lt;resultado&gt;. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir agregar un comentario opcional. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Comentario | Resultado |
| --- | --- |
| Un comentario con texto distintivo | conserva el texto ingresado |
| El comentario sin completar | muestra el entrenamiento sin comentario |

| ENTR-REG-17 | |
| --- | --- |
| **Scenario** | Ver fotos en la guía, el catálogo y el detalle |
| Flujo | **Given** ejercicios con imágenes distintas en movilidad, core y fuerza, un ejercicio adicional con foto en el catálogo y otro sin foto.<br>**When** el Alumno revisa la guía y el catálogo y agrega los ejercicios.<br>**Then** en cada lugar donde aparece un ejercicio con foto se puede abrir su propia imagen.<br>**And** en cada lectura pertinente se puede recuperar la imagen asociada al ejercicio, mientras que el ejercicio sin foto sigue disponible y no ofrece una imagen inexistente. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| ENTR-REG-18 | |
| --- | --- |
| **Scenario Outline** | Impedir finalizar un entrenamiento incompleto |
| Flujo | **Given** una carga con &lt;composición incompleta&gt;.<br>**When** el Alumno intenta finalizar en el formulario o envía la carga incompleta directamente a la API.<br>**Then** se indica qué falta y no se guarda ningún entrenamiento, ejercicio ni serie.<br>**And** al completar los datos para tener al menos un ejercicio y una serie por ejercicio el registro se puede confirmar. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe exigir, para finalizar, al menos un ejercicio realizado y que cada uno tenga al menos una serie.<br>RN: Para finalizar un entrenamiento se necesita al menos un ejercicio realizado, y cada ejercicio con al menos una serie. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Composición incompleta |
| --- |
| Ningún ejercicio |
| Un ejercicio con una serie válida y otro sin series |

| ENTR-REG-19 | |
| --- | --- |
| **Scenario** | Revertir un registro si falla la escritura de un hijo |
| Flujo | **Given** un entrenamiento válido y un fallo controlado de PostgreSQL al escribir una de sus series.<br>**When** se intenta registrar el entrenamiento.<br>**Then** no se confirma el registro y no quedan filas de ese entrenamiento, sus ejercicios ni sus series. |
| HU asociadas | HU 8 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe exigir, para finalizar, al menos un ejercicio realizado y que cada uno tenga al menos una serie. |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |
