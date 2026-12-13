# Casos de prueba de HU 9 y HU 10

Los identificadores HIST-ENTR-* y ENTR-ULTCARG-* son propuestos. El estado **Pendiente** corresponde a la ejecución de esta matriz. La cobertura existente de [Entrenamientos](../../../test/integration/entrenamientos.spec.ts) y del [validador de dominio](../../../src/modules/entrenamientos/domain/services/consulta-entrenamientos.validator.spec.ts) sirve como punto de partida para reutilizar escenarios y agregar las variantes que faltan.

En los casos con más de un nivel, usar los mismos datos de negocio y el mismo identificador. En sistema, verificar lo que ve y puede hacer la persona. En integración HTTP, verificar estado y cuerpo con NestJS y PostgreSQL 18 mediante Testcontainers. En las unitarias, usar entidades y el validador reales, con dobles de los puertos en los casos de uso. Para la descarga de fotos, reutilizar S3Mock.

Preparar cada ejemplo de forma aislada. Usar cuentas activas de Alumno y Profesor con `entrenamiento:consultar`, salvo que el caso indique otra condición, y `ejercicio:consultar` para el Alumno que usa el catálogo. Para pruebas manuales, preparar los datos en un entorno de prueba con frontend y backend integrados. El selector de alumnos asignados depende del flujo de HU 22, según el [diseño del cambio](design.md).

Se conserva el texto de los criterios y de las RN tal como se compartieron. En el [catálogo de reglas](../../../docs/dominio/Reglas%20de%20negocio.md), RN-28 incluye la palabra «asignado» después de «profesor».

## HU 9 - Consultar el historial de entrenamientos

| ***HIST-ENTR-01*** | |
| --- | --- |
| **Scenario Outline** | Consultar el historial propio con o sin profesor asignado |
| **Flujo** | **Given** un Alumno activo con `<asignación>`, un entrenamiento propio y otro de un alumno distinto.<br>**When** abre Historial desde su sesión.<br>**Then** ve únicamente su entrenamiento y puede abrir su detalle.<br>**And** por HTTP, `GET /api/alumnos/me` devuelve el identificador del titular y `<profesorAsignado>`, y el historial y el detalle propios responden `200`. |

| Asignación | `profesorAsignado` |
| --- | --- |
| Profesor activo asignado | Objeto con el `id` y `nombre` de ese profesor |
| Sin profesor asignado | `null` |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.<br>**RN-28.** Un alumno sin profesor puede seguir consultando su plan y entrenando.<br>**RN-35.** El plan y los entrenamientos de un alumno son visibles para su profesor y solo para ese alumno. |
| **Tipo de prueba/s** | Sistema manual, integración HTTP y unitaria del servicio de dominio `ConsultaEntrenamientosValidator` para el acceso del titular en ambas variantes. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-02*** | |
| --- | --- |
| **Scenario** | Elegir un alumno asignado y consultar su historial |
| **Flujo** | **Given** un Profesor activo con dos alumnos activos asignados, un alumno asignado a otro profesor y entrenamientos distintos para cada uno.<br>**When** abre el selector de alumnos, elige al primero, abre un detalle y después selecciona al segundo.<br>**Then** el selector ofrece únicamente sus alumnos asignados y cada selección muestra el listado y el detalle del alumno elegido, sin arrastrar datos de la selección anterior.<br>**And** la API responde `200` para el listado y el detalle de cada alumno asignado. |
| **HU asociadas** | HU 9 |
| **Criterios de aceptación y reglas de negocio** | Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.<br>**RN-35.** El plan y los entrenamientos de un alumno son visibles para su profesor y solo para ese alumno. |
| **Tipo de prueba/s** | Sistema manual para selector y cambio de alumno, integración HTTP para historial y detalle, y unitaria de `ConsultaEntrenamientosValidator` para el Profesor asignado. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-03*** | |
| --- | --- |
| **Scenario Outline** | Rechazar el acceso a entrenamientos ajenos |
| **Flujo** | **Given** un Alumno activo con un entrenamiento que contiene un ejercicio con foto, y `<actor>` con permiso de consulta.<br>**When** el actor intenta abrir el historial o el detalle de ese Alumno.<br>**Then** las dos consultas devuelven `403` con código `ENTRENAMIENTO_AJENO`.<br>**And** si la interfaz expone un enlace al recurso, al abrirlo con esa sesión no muestra datos del titular, series ni fotos. |

| Actor | Relación con el titular |
| --- | --- |
| Otro Alumno activo | Tiene un identificador de Alumno distinto al del titular |
| Profesor activo | El titular está asignado a otro Profesor |
| Profesor activo | El titular no tiene profesor asignado |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.<br>**RN-35.** El plan y los entrenamientos de un alumno son visibles para su profesor y solo para ese alumno. |
| **Tipo de prueba/s** | Sistema manual si la interfaz admite enlaces directos, integración HTTP, unitaria de `ConsultaEntrenamientosValidator` para las tres variantes y unitarias de `ListEntrenamientosUseCase` y `FindEntrenamientoByIdUseCase` para comprobar que el rechazo impide consultar el listado o cargar ejercicios, series y fotos del detalle, respectivamente. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-05*** | |
| --- | --- |
| **Scenario Outline** | Cargar el historial en páginas de diez y mantener el orden |
| **Flujo** | **Given** un Alumno con `<total>` entrenamientos visibles repartidos entre dos planes, y un registro dado de baja más reciente que todos ellos.<br>**And** si hay 12 visibles, el décimo y el undécimo comparten el mismo instante y tienen identificadores distintos.<br>**When** abre su historial, avanza si existe una segunda página y vuelve a la primera.<br>**Then** ve `<primera>` y `<segunda>` entrenamientos según la página, cada uno con su fecha y el plan que le corresponde.<br>**And** el orden es descendente por fecha, con el identificador mayor primero en el empate, sin registros repetidos ni dados de baja.<br>**And** la API devuelve `limit: 10` y `<totalPages>`. |

| Total visible | Primera página | Segunda página | `totalPages` |
| --- | --- | --- | --- |
| 9 | 9 | No disponible en la interfaz | 1 |
| 10 | 10 | No disponible en la interfaz | 1 |
| 11 | 10 | 1 | 2 |
| 12 | 10 | 2 | 2 |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema debe listar los entrenamientos del alumno ordenados del más reciente al más antiguo, indicando la fecha y el plan asociado.<br>El sistema debe usar paginación, trayendo inicialmente de a 10 entrenamientos. |
| **Tipo de prueba/s** | Sistema manual con 10 y 12 registros, e integración HTTP con el outline completo. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-06*** | |
| --- | --- |
| **Scenario Outline** | Filtrar por fechas e informar cuando el historial queda vacío |
| **Flujo** | **Given** cuatro entrenamientos del mismo Alumno, A el `31/05/2026 23:59:59.999`, B el `01/06/2026 00:00`, C el `01/06/2026 23:59:59.999` y D el `02/06/2026 00:00`, en hora de Buenos Aires, y otro Alumno sin entrenamientos.<br>**When** se consulta el historial de `<titular>` con `<filtro>`.<br>**Then** aparecen `<registros>` en ese orden.<br>**And** si no hay resultados, la interfaz informa que no hay entrenamientos para la consulta y la API responde `200` con `items: []` y `totalPages: 0`. |

| Titular | Filtro | Registros esperados |
| --- | --- | --- |
| Alumno con entrenamientos | Desde `2026-06-01` hasta `2026-06-01` | C, B |
| Alumno con entrenamientos | Desde `2026-05-31` hasta `2026-06-01` | C, B, A |
| Alumno con entrenamientos | Solo desde `2026-06-01` | D, C, B |
| Alumno con entrenamientos | Solo hasta `2026-06-01` | C, B, A |
| Alumno con entrenamientos | Desde `2026-06-03` hasta `2026-06-04` | Ninguno |
| Alumno con entrenamientos | Sin fechas, después de quitar el filtro anterior | D, C, B, A |
| Alumno sin entrenamientos | Sin fechas | Ninguno |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema debe permitir seleccionar un rango de fechas para acotar el listado.<br>Si no hay entrenamientos, el sistema debe informarlo. |
| **Tipo de prueba/s** | Sistema manual con rangos completos, limpieza del filtro e historial sin registros. Integración HTTP con todos los ejemplos, incluidos los límites de día y los extremos independientes. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-07*** | |
| --- | --- |
| **Scenario Outline** | Rechazar entradas inválidas en las consultas de historial y detalle |
| **Flujo** | **Given** un Alumno autenticado con permiso y al menos un entrenamiento propio.<br>**When** solicita `<consulta>` con `<entrada>`.<br>**Then** la API responde `400` e identifica `<campo>`.<br>**And** en la variante de rango invertido, la interfaz impide aplicar el rango o informa el error y permite corregirlo. |

| Consulta | Entrada | Campo |
| --- | --- | --- |
| Historial | `fechaDesde=2026-02-30` | `fechaDesde` |
| Historial | `fechaHasta=01/06/2026` | `fechaHasta` |
| Historial | `fechaDesde=2026-06-02&fechaHasta=2026-06-01` | `fechaHasta` |
| Historial | `page=0` | `page` |
| Historial | `page=1.5` | `page` |
| Historial | `limit=0` | `limit` |
| Historial | `limit=101` | `limit` |
| Historial | `alumnoId=0` en la ruta | `alumnoId` |
| Detalle | `entrenamientoId=abc` en la ruta | `entrenamientoId` |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema debe permitir seleccionar un rango de fechas para acotar el listado.<br>El sistema debe usar paginación, trayendo inicialmente de a 10 entrenamientos.<br>El sistema debe permitir ver el detalle de un entrenamiento: ejercicios, series (cantidad y peso) y comentario. |
| **Tipo de prueba/s** | Integración HTTP y sistema manual para el rango invertido. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-08*** | |
| --- | --- |
| **Scenario Outline** | Ver el detalle, las series y la foto vigente cuando exista |
| **Flujo** | **Given** un entrenamiento propio con comentario «Sesión completa», Sentadilla con sus series `(8, 22.5)`, `(10, 0)` y `(12, sin peso)`, y Fondos con una serie `(8, sin peso)` y sin foto.<br>**And** Sentadilla tiene `<foto>`.<br>**When** el Alumno abre el detalle desde el historial.<br>**Then** aparecen la fecha, el plan, el comentario y todas las series asociadas al ejercicio correcto. El peso cero y el peso sin registrar se distinguen.<br>**And** se cumple `<resultado de foto>` y Fondos no ofrece una imagen. |

| Foto de Sentadilla | Resultado de foto |
| --- | --- |
| Tiene una foto vigente | La interfaz permite verla. La URL de la API descarga la imagen vigente |
| No tiene foto | La interfaz muestra el ejercicio sin una imagen para abrir. La API devuelve `foto: null` |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema debe permitir ver el detalle de un entrenamiento: ejercicios, series (cantidad y peso) y comentario.<br>Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.<br>**RN-39.** La foto de un ejercicio es opcional. |
| **Tipo de prueba/s** | Sistema manual, integración HTTP con PostgreSQL y S3Mock, y unitaria de `FindEntrenamientoByIdUseCase` con un doble del puerto de almacenamiento para verificar la proyección y que solo se firme la clave presente. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

| ***HIST-ENTR-09*** | |
| --- | --- |
| **Scenario Outline** | Informar que un entrenamiento ya no está disponible |
| **Flujo** | **Given** un Alumno activo autorizado y un entrenamiento `<disponibilidad>`.<br>**When** solicita su detalle por identificador.<br>**Then** la API responde `404` con código `ENTRENAMIENTO_NO_ENCONTRADO` y no devuelve el detalle ni una URL de foto. |

| Disponibilidad | Comprobación en el caso de uso |
| --- | --- |
| Inexistente | La primera lectura devuelve `null` y se omite la carga del detalle |
| Dado de baja antes de consultar | La primera lectura ya lo excluye. Cubrir por HTTP con un registro real dado de baja |
| Dado de baja entre la primera lectura y la del detalle | La segunda lectura devuelve `null`. Reproducir con el doble del repositorio y comprobar que no se resuelven fotos |

| **HU asociadas** | HU 9 |
| --- | --- |
| **Criterios de aceptación y reglas de negocio** | El sistema debe permitir ver el detalle de un entrenamiento: ejercicios, series (cantidad y peso) y comentario. |
| **Tipo de prueba/s** | Integración HTTP para inexistente y baja previa. Unitaria de `FindEntrenamientoByIdUseCase` para ausencia en la primera o segunda lectura. |
| **Estado** | Pendiente |
| **Descripción del error** | - |

## HU 10 - Consultar última carga usada en un ejercicio

| ENTR-ULTCARG-1 | |
| --- | --- |
| Scenario Outline | Buscar por nombre y seleccionar un ejercicio del catálogo |
| Flujo | **Given** dos ejercicios vigentes, «Extensión de piernas» y «Extensión de espalda», con cargas distintas para el alumno, y «Extensión de cadera» dado de baja.<br>**When** el alumno abre el selector para consultar la última carga y busca el término del ejemplo.<br>**Then** el selector muestra los ejercicios esperados. Si el alumno selecciona uno, ve la carga que corresponde a ese ejercicio. Si la búsqueda queda vacía, la interfaz informa que no hay coincidencias. |
| HU asociadas | HU 10 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir seleccionar un ejercicio del catálogo, con búsqueda por nombre. |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Pendiente |
| Descripción del error | - |

| Término | Ejercicios esperados | Selección |
| --- | --- | --- |
| « EXtension » con espacios al inicio y al final | Extensión de piernas y Extensión de espalda | Extensión de espalda |
| «piernas» | Extensión de piernas | Extensión de piernas |
| «zzsincoincidencias» | Ninguno | Ninguna |

| ENTR-ULTCARG-2 | |
| --- | --- |
| Scenario Outline | Recuperar todas las series de la última ejecución propia |
| Flujo | **Given** que el alumno realizó Sentadilla el 1 de julio con una serie de 3 repeticiones y 60 kg, y el 2 de julio con tres series: 5 repeticiones y 27,5 kg, 8 repeticiones y 0 kg, y 6 repeticiones sin peso registrado. Las ejecuciones pertenecen a un plan anterior.<br>**And** existe el registro adicional del ejemplo.<br>**When** el alumno consulta la última carga de Sentadilla.<br>**Then** obtiene la fecha del 2 de julio y exactamente las tres series esperadas, con distinción entre peso cero y peso sin registrar. |
| HU asociadas | HU 10 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe mostrar fecha y series (cantidad y peso) de la última vez que se realizó el ejercicio en un entrenamiento.<br>RN: El plan y los entrenamientos de un alumno son visibles para su profesor y solo para ese alumno. |
| Tipo de prueba/s | Sistema, Integración, Unitaria de FindUltimaCargaUseCase |
| Estado | Pendiente |
| Descripción del error | - |

| Registro adicional | Comprobación |
| --- | --- |
| Entrenamiento propio posterior con otro ejercicio | Se recupera la última ejecución de Sentadilla |
| Entrenamiento posterior de otro alumno con Sentadilla | Se recupera únicamente la carga del alumno que consulta |
| Entrenamiento propio posterior con Sentadilla, dado de baja | El entrenamiento dado de baja queda excluido |
| Otro entrenamiento propio con Sentadilla en el mismo instante del 2 de julio | Se elige el entrenamiento de mayor identificador. Prepararlo con las tres series esperadas y el de menor identificador con una serie distinta |

| ENTR-ULTCARG-3 | |
| --- | --- |
| Scenario Outline | Informar que el alumno aún no realizó un ejercicio vigente |
| Flujo | **Given** un ejercicio vigente del catálogo y el historial previo del ejemplo.<br>**When** el alumno selecciona ese ejercicio y consulta su última carga.<br>**Then** la consulta devuelve una última carga vacía y la interfaz informa que el alumno todavía no tiene carga registrada para ese ejercicio. |
| HU asociadas | HU 10 |
| Criterios de aceptación y reglas de negocio | CA: Si el ejercicio nunca fue realizado, el sistema debe informarlo. |
| Tipo de prueba/s | Sistema, Integración, Unitaria de FindUltimaCargaUseCase |
| Estado | Pendiente |
| Descripción del error | - |

| Historial previo |
| --- |
| El alumno nunca registró entrenamientos |
| El alumno registró entrenamientos con otros ejercicios |
| Solo otro alumno realizó el ejercicio seleccionado |

| ENTR-ULTCARG-4 | |
| --- | --- |
| Scenario Outline | Distinguir un ejercicio no disponible de un ejercicio vigente sin carga |
| Flujo | **Given** un alumno activo con permiso y el identificador del ejemplo.<br>**When** solicita la última carga de ese ejercicio.<br>**Then** la consulta informa que el ejercicio no está disponible.<br>**And** el caso de uso termina sin buscar cargas en el repositorio de entrenamientos. |
| HU asociadas | HU 10 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir seleccionar un ejercicio del catálogo, con búsqueda por nombre.<br>CA: Si el ejercicio nunca fue realizado, el sistema debe informarlo. |
| Tipo de prueba/s | Integración, Unitaria de FindUltimaCargaUseCase |
| Estado | Pendiente |
| Descripción del error | - |

| Identificador |
| --- |
| Identificador positivo de un ejercicio inexistente |
| Identificador de un ejercicio dado de baja, preparado sin registros que impidan la baja |

| ENTR-ULTCARG-5 | |
| --- | --- |
| Scenario Outline | Restringir la consulta de última carga y validar el ejercicio solicitado |
| Flujo | **Given** un ejercicio vigente con una carga registrada por un alumno y la condición del ejemplo.<br>**When** se consulta la última carga con el identificador indicado.<br>**Then** la consulta se rechaza por el motivo esperado y la carga del alumno queda protegida.<br>**And** en el caso del profesor sin perfil de alumno activo, el caso de uso termina sin consultar el catálogo ni el repositorio de entrenamientos. |
| HU asociadas | HU 10 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe mostrar fecha y series (cantidad y peso) de la última vez que se realizó el ejercicio en un entrenamiento.<br>RN: El plan y los entrenamientos de un alumno son visibles para su profesor y solo para ese alumno. |
| Tipo de prueba/s | Integración, Unitaria de FindUltimaCargaUseCase |
| Estado | Pendiente |
| Descripción del error | - |

| Condición | Identificador solicitado | Motivo esperado del rechazo |
| --- | --- | --- |
| Sesión ausente | Identificador del ejercicio vigente | Se requiere una sesión válida |
| Alumno activo sin permiso de consulta | Identificador del ejercicio vigente | Falta el permiso para consultar entrenamientos |
| Profesor activo con permiso, asignado al alumno que registró la carga | Identificador del ejercicio vigente | La consulta requiere un perfil de alumno activo |
| Alumno activo con permiso | 0 | El identificador debe ser positivo |
| Alumno activo con permiso | 1,5 | El identificador debe ser entero |
