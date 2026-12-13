# Spec Delta

## Purpose

Permitir al Alumno y a su Profesor asignado consultar la constancia, el récord histórico y la evolución a partir de entrenamientos finalizados.

## ADDED Requirements

### Requirement: Autorizar el seguimiento del alumno

Las tres consultas SHALL exigir sesión válida, el permiso efectivo `entrenamiento:consultar` y un perfil activo de Alumno titular o Profesor asignado al titular, incluso si el Alumno asignado está dado de baja. El permiso MUST NOT sustituir los controles de actividad y pertenencia. Los identificadores de ruta MUST ser enteros positivos (HU 11, HU 12, HU 13, RN-34 y RN-35).

#### Scenario: Retirar y restituir el permiso de consulta

- **Given** un Alumno titular o Profesor asignado con sesión válida y acceso al seguimiento
- **When** se retira `entrenamiento:consultar` de su rol
- **Then** las tres consultas responden 403 con `SIN_PERMISO`, incluso usando la sesión anterior
- **And** al restituir el permiso las consultas vuelven a estar habilitadas si el perfil y la pertenencia siguen siendo válidos

#### Scenario: Consultar datos propios o de un alumno asignado

- **Given** un Alumno activo que consulta sus datos o un Profesor activo que selecciona a un Alumno asignado, activo o dado de baja
- **When** solicita asistencias, récord o evolución con identificadores válidos y disponibles
- **Then** recibe 200 con información exclusiva del titular solicitado

#### Scenario: Impedir el acceso ajeno

- **Given** una sesión válida de otro Alumno, un Profesor sin asignación o un Usuario sin perfil activo habilitado
- **When** solicita cualquiera de las tres consultas
- **Then** recibe 403, igual que si el titular no existe

#### Scenario: Exigir sesión

- **Given** una solicitud sin sesión válida
- **When** se consulta Seguimiento
- **Then** la API responde 401

#### Scenario: Rechazar identificadores inválidos

- **Given** una sesión habilitada
- **When** se indica un alumnoId o ejercicioId fraccionario, no numérico o menor que uno
- **Then** la API responde 400

### Requirement: Acotar el período y seleccionar el agrupamiento

Asistencias y evolución SHALL aceptar fechaDesde y fechaHasta en YYYY-MM-DD, inclusivas en America/Argentina/Buenos_Aires. Cada extremo omitido MUST completarse de forma independiente. El fin es hoy y el inicio es un mes antes de hoy para asistencias o seis para evolución, ajustado al último día del mes si corresponde. El parámetro agruparPor SHALL admitir ninguno, semana o mes y tomar ninguno por defecto. Las semanas van de lunes a domingo y los meses son calendario (HU 11, HU 13 y RN-40).

#### Scenario: Usar fechas predeterminadas

- **Given** que hoy es 31 de agosto de 2026 en Argentina
- **When** se omiten ambas fechas
- **Then** asistencias comienza el 31 de julio y evolución el 28 de febrero de 2026, ambas hasta el 31 de agosto inclusive

#### Scenario: Validar el período efectivo

- **Given** una consulta autorizada
- **When** se indica una fecha imposible, un inicio posterior al fin tras completar los extremos o un agrupamiento desconocido
- **Then** la API responde 400

### Requirement: Consultar asistencias

GET /api/seguimiento/asistencias/{alumnoId} SHALL devolver fechas ordenadas de forma ascendente, una por entrenamiento finalizado del período. Al agrupar SHALL agregar los conteos de todos los intervalos que intersectan el rango, incluidos los de cero entrenamientos, contando solo los registros del rango (HU 11 y RN-40).

#### Scenario: Contar semanas con y sin asistencias

- **Given** dos entrenamientos el mismo lunes y ninguno el resto de esa semana ni la siguiente
- **When** se consultan ambas semanas con agruparPor=semana
- **Then** fechas contiene dos entradas y agrupacion devuelve los conteos 2 y 0

#### Scenario: Período vacío

- **Given** un período sin entrenamientos
- **When** se solicitan asistencias sin agrupamiento
- **Then** la respuesta es 200 con fechas vacías

### Requirement: Elegir la mejor serie del ejercicio

Récord y evolución SHALL considerar solo series del Alumno y ejercicio seleccionados en entrenamientos finalizados vigentes. Gana el mayor peso positivo y después la mayor cantidad. Si todos los pesos son cero o ausentes gana la mayor cantidad. En empate total MUST ganar la más antigua. Cada mejor serie SHALL indicar fecha real del entrenamiento, cantidad y peso. Un ejercicio inexistente o dado de baja SHALL producir 404 para el solicitante autorizado (HU 12, HU 13, RN-41 y RN-42).

#### Scenario: Resolver prioridades y empates

- **Given** series de 10 repeticiones con 60 kg, 5 con 65 kg y dos de 6 con 65 kg
- **When** se elige la mejor de esas series
- **Then** gana la primera de 6 con 65 kg

#### Scenario: Comparar series sin peso positivo

- **Given** una serie de cantidad 12 sin peso y otra de cantidad 10 con peso cero
- **When** se elige la mejor
- **Then** gana la de cantidad 12 y conserva su peso nulo

### Requirement: Consultar el récord histórico

GET /api/seguimiento/record/{alumnoId}/{ejercicioId} SHALL devolver en record la mejor serie de todo el historial del ejercicio elegido en el catálogo (HU 12, RN-41 y RN-42).

#### Scenario: Recuperar una mejor serie de un plan anterior

- **Given** que la mejor serie corresponde a un plan anterior y la última sesión tiene una mejor serie inferior
- **When** se consulta el récord
- **Then** se devuelve la mejor serie del plan anterior con su fecha

#### Scenario: Ejercicio disponible nunca realizado

- **Given** un ejercicio vigente sin series del titular
- **When** se consulta el récord
- **Then** la API responde 200 con record nulo

### Requirement: Consultar la evolución del ejercicio

GET /api/seguimiento/evolucion/{alumnoId}/{ejercicioId} SHALL devolver en series las mejores series en orden cronológico para lista o gráfico. Sin agrupamiento corresponde una mejor serie por entrenamiento con el ejercicio. Al agrupar SHALL devolver la mejor serie de cada semana o mes con registros, limitada al período y con su fecha real (HU 13, RN-40, RN-41 y RN-42).

#### Scenario: Comparar los tres modos sobre las mismas sesiones

- **Given** que en enero de 2026 las mejores series son 60 kg el lunes 5, 70 kg el viernes 9 y 65 kg el lunes 12, y en marzo hay 75 kg el día 2
- **When** se consulta de enero a marzo sin agrupar o con ninguno
- **Then** se reciben las cuatro mejores series en ese orden
- **And** por semana se reciben las del 9 y 12 de enero y 2 de marzo
- **And** por mes se reciben las del 9 de enero y 2 de marzo, sin punto en febrero

#### Scenario: Recortar un intervalo

- **Given** un lunes con 80 kg y un viernes de la misma semana con 60 kg
- **When** se agrupa por semana desde el martes hasta el viernes
- **Then** solo aparece la mejor serie del viernes, con intervalo.desde igual al martes e intervalo.hasta igual al viernes. En agrupación mensual también se recorta el mes a los límites inclusivos del filtro. Sin agrupar, la mejor serie solo contiene fecha, cantidad y peso.

### Requirement: Comparar los extremos de la evolución

La evolución SHALL devolver primera y ultima con las mejores series del primer y último entrenamiento del período que incluyen el ejercicio. Cada extremo SHALL incluir fecha, cantidad y peso original, independientemente del agrupamiento. La respuesta omite variacion (HU 13 y RN-42).

#### Scenario: Conservar los extremos aunque el gráfico muestre un único punto

- **Given** tres sesiones de la misma semana con 8 repeticiones a 60 kg, 5 a 70 kg y 7 a 65 kg en ese orden
- **When** se consulta la evolución semanal
- **Then** la mejor serie visible es la de 70 kg y los extremos son las series de 60 y 65 kg
- **And** los extremos son idénticos al consultar por entrenamiento o mes

#### Scenario: Una única sesión

- **Given** una sola sesión con el ejercicio en el período
- **When** se consulta la evolución
- **Then** primera y ultima contienen la misma mejor serie

#### Scenario: Sin registros en el período

- **Given** un ejercicio disponible sin registros del Alumno en el rango
- **When** se consulta la evolución con cualquier agrupamiento
- **Then** la respuesta es 200 con series vacías y primera y ultima nulas
