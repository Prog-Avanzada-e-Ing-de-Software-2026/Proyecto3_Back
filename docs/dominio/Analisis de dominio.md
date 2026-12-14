# Análisis de dominio

## Historial de versiones

| Versión | Autores | Descripción de la versión | Fecha de finalización |
| :---- | :---- | :---- | :---- |
| 0.1 | Correa, Valentin; Gómez Ferrero, Andrés ; Letona, Mateo; Liendo Ortiz, Agustín; Wursten Gill, Santiago | Borrador inicial creado para distribución y revisión.  | 20/10/26 |
| 1.0 | Correa, Valentin; Gómez Ferrero, Andrés ; Letona, Mateo; Liendo Ortiz, Agustín; Wursten Gill, Santiago | Se actualizaron y completaron el lenguaje ubicuo y las reglas de negocio. | 28/10/26 |
| 1.1 | Wursten Gill, Santiago | Se ajustó la relación entre plan y entrenamiento y se actualizaron las decisiones de diseño. | 30/11/26 |
| 1.2 | Wursten Gill, Santiago | Se adecúan el lenguaje ubicuo, las reglas de negocio y los comportamientos del dominio a la reducción del alcance del MVP. Se refinan comportamientos de entidades y reglas de negocio. Se actualizaron los objetivos de la Visión del Dominio, ajustando los tiempos establecidos para las operaciones principales del sistema. | 13/12/26 |

## Visión del dominio

El dominio en el que trabajamos es el de un gimnasio, donde los profesores acompañan a los alumnos en sus entrenamientos. Para organizar y realizar un seguimiento de esta actividad, es necesario poder elaborar y consultar planes de entrenamiento, así como registrar los ejercicios realizados por cada alumno.\
Actualmente, estos procesos se llevan a cabo de manera mayormente manual, mediante registros en papel. Esto vuelve las tareas más tediosas y dificulta mantener un seguimiento constante del entrenamiento, lo que puede llevar a que los usuarios abandonen el registro de su actividad. Por esto, el problema que buscamos resolver mediante nuestro MVP es agilizar la planificación, el registro y el seguimiento del entrenamiento físico.\
Sabremos que hemos alcanzado nuestro propósito si se cumplen los siguientes objetivos:

- Registrar un nuevo plan de entrenamiento en menos de 3 minutos.
- Registrar un ejercicio realizado, incluyendo sus series, en menos de 30 segundos.
- Consultar un plan de entrenamiento en menos de 15 segundos.
- Consultar el peso utilizado en la última ejecución de un ejercicio en menos de 20 segundos.
- Consultar y comparar el rendimiento actual de un alumno con el que tenía hace 6 meses en menos de 30 segundos.

## Lenguaje ubicuo

| Término | Significado en el dominio |
| :---- | :---- |
| **Plan** | Es la rutina de entrenamiento, conjunto de ejercicios que el profesor prescribe a un alumno para un período de entre 4 y 12 semanas. Se organiza en tres bloques (movilidad, core y fuerza), se reparte en días de entrenamiento e incluye cómo deben variar las cantidades semana a semana.  |
| **Profesor** | Profesional de educación física que trabaja en el gimnasio. Prepara los planes de sus alumnos y supervisa su entrenamiento.   |
| **Alumno** | Cliente del gimnasio que asiste al mismo a entrenar y para quien el profesor arma los planes. Tiene un profesor asignado.  |
| **Número de plan** | Los planes de un mismo alumno se enumeran de manera sucesiva. El número indica el orden en que fue armado respecto de los demás planes de ese alumno (el plan 1 es el primero que se le preparó).  |
| **Movilidad** | Bloque del plan con los ejercicios de calentamiento. Es el mismo para todos los días del plan.  |
| **Core** | Bloque del plan con los ejercicios de zona media. Es el mismo para todos los días del plan.  |
| **Fuerza** | Bloque del plan con los ejercicios principales del entrenamiento. Cada día tiene el suyo y suele estar dirigido a un grupo muscular o tipo de trabajo particular (piernas, espalda y bíceps, aeróbico, etc.). |
| **Día del plan** | Detalle del bloque de fuerza para una de las jornadas de entrenamiento del plan. No se refiere a lunes, martes o miércoles, sino al primer, segundo o tercer día que el alumno asiste a entrenar.  |
| **Ejercicio** | Actividad concreta que se puede realizar en el gimnasio (por ejemplo, sentadilla o plancha). Se define en el catálogo con su categoría, el material que requiere y la unidad en que se mide. Es la definición general: no dice cuánto ni cuándo se hace.  |
| **Ejercicio Planificado** | Inclusión de un ejercicio en un bloque del plan, en una posición determinada. Indica qué ejercicio se hace y en qué orden.  |
| **Ejercicio Realizado** | Ejercicio que el alumno efectivamente hizo en un entrenamiento, junto con las series que completó.  |
| **Entrenamiento** | Visita de un alumno al gimnasio en un día particular, en la que registra lo que hizo. Toma un plan como referencia, pero se arma libremente y no tiene que coincidir con lo planificado.  |
| **Serie** | Cada tanda de un ejercicio que el alumno realiza antes de descansar. Registra la cantidad hecha (repeticiones, minutos, etc., según la unidad del ejercicio) y, si corresponde, el peso utilizado.  |
| **Prescripción semanal** | Indicación de cuánto hacer en una semana puntual del plan. El conjunto de las prescripciones de un plan define cómo cambia la exigencia a lo largo del período. |
| **Objetivo Plan** | Clasificación de los planes según lo que se busca lograr con ellos (por ejemplo, hipertrofia o fuerza). Es un dato de catálogo que comparten muchos planes.  |
| **Unidad** | Medida en que se expresa la cantidad a realizar de un ejercicio (repeticiones, minutos, etc.). Cada ejercicio tiene una. |
| **Material** | Máquina o elemento del gimnasio (mancuerna, barra, banco, etc.) que requiere un ejercicio. |
| **Categoría Ejercicio** | Clasificación del ejercicio según su objetivo (por ejemplo, movilidad, core o piernas). |
| **RIR** | Repeticiones en reserva: cuántas repeticiones más podría haber hecho el alumno al terminar una serie. Indica qué tan cerca del límite se busca trabajar.  |
| **Récord de ejercicio** | La mejor serie de todo el historial.  |
| **Mejor serie de un ejercicio** | Si el ejercicio se hace con peso, es la de mayor peso (si empatan, la de más cantidad). Sin peso, es la de mayor cantidad (reps, segundos o metros). |
| **Evolución por ejercicio** | Comparación de la mejor serie por fecha de entrenamiento, para un periodo indicado. |
| **Catálogo** | Conjunto de datos maestros que ofrecen las opciones disponibles para armar planes, registrar entrenamientos y realizar consultas de seguimiento: ejercicios, categorías de ejercicio, materiales, unidades de medida y objetivos de plan. |
| **Nómina**	 | Listado de las personas del gimnasio, alumnos y profesores, con su estado (activo o dado de baja) y, en el caso de los alumnos, su profesor asignado. |

## Bounded Context

El MVP se resuelve en un único bounded context, **Entrenamiento**, que es el núcleo del sistema. En él conviven el catálogo de ejercicios, la planificación mediante planes, el registro de los entrenamientos realizados, la evolución del alumno y las personas involucradas, que son el alumno y el profesor.\
Se decidió no dividirlo porque todas estas áreas comparten actores y vocabulario, y están fuertemente acopladas: el entrenamiento hace referencia al plan, ambos usan ejercicios del catálogo y la evolución se calcula a partir de los entrenamientos realizados. Separarlas exigiría definir traducciones entre modelos, referencias por id e integración por eventos, un costo de análisis e implementación que un MVP no justifica, sobre todo con un solo equipo y un único despliegue, sin microservicios. El beneficio de separar es sobre todo conceptual, y se puede compensar en gran parte con agregados bien definidos y un lenguaje ubicuo claro.\
A futuro, el contexto podría dividirse. El primer candidato es **evolución y estadísticas**, que es de solo lectura, tiene vocabulario propio (récord personal, evolución) y puede crecer mucho en comparativas, reportes y analítica. Otros candidatos son la **planificación** y el **registro de entrenamientos**, que tienen distintos ciclos de vida (el profesor edita los planes, mientras que los entrenamientos son un historial que escribe sobre todo el alumno), y el **catálogo de ejercicios**. Los disparadores para dividir serían la aparición de equipos dedicados, la necesidad de escalar o desplegar partes por separado, o una divergencia real del vocabulario entre áreas. Hoy no se da ninguno de ellos.\
Quedan fuera del alcance del MVP, pero son contextos reconocibles que podrían sumarse en versiones futuras:\
**Gestión del gimnasio**: abarca cuotas, pagos, turnos, reservas, facturación y administración comercial.\
**Salud y composición corporal**: abarca peso, medidas, lesiones y evaluaciones físicas, que podría informar o restringir la planificación, por ejemplo evitando ciertos ejercicios ante una lesión.\
**Comunicación y notificaciones**: recordatorios y mensajes entre profesor y alumno, que reaccionarían a hechos del entrenamiento como un entrenamiento finalizado o un plan asignado.

## Modelo de dominio propuesto

Para decidir si un concepto es entidad o value object nos preguntamos si el sistema necesita saber cuál es o solo qué valor tiene. Es entidad cuando alguien lo carga y lo mantiene, otros objetos lo referencian y debe seguir siendo el mismo aunque se modifiquen sus datos. Por ejemplo, si se corrige la descripción de un objetivo, todos los planes que lo usan deben seguir apuntando a ese mismo objetivo. Es value object cuando solo describe una característica de otro objeto, no se referencia desde afuera y, si cambia, se reemplaza por otro valor en lugar de editarse. Un caso típico es una serie de 6 repeticiones, que es igual a cualquier otra de 6 repeticiones.\
Se identifican dos agregados principales, el primero de los cuales es Plan:

***Plan (Aggregate root):*** Representa la planificación del entrenamiento de un alumno, armada por su profesor. Se divide en los bloques de movilidad y core, comunes a todos los días, y fuerza, que cambia según el día.\
Atributos: id, fechaDesde, fechaHasta, númeroPlan, fechaRegistro, movilidad, core, diasPlan, objetivo, alumno, profesor, prescripcionesSemanales, comentario.\
Comportamientos principales: estaActivo(), abarcaRangoDeFechas(fechaDesde,fechaHasta), asegurarPuedeDarseDeBaja().\
Los atributos movilidad y core contienen varios EjercicioPlanificados.\
El comportamiento abarcaRangoDeFechas() se usa para verificar que cuando un plan se cargue no exista un plan existente con el cual se solapen las fechas (devolverá TRUE si sus rangos de fecha se solapan aunque sea parcialmente).\
El comportamiento estaActivo() devuelve TRUE si la fecha actual está dentro de su rango de fechas.\
El comportamiento asegurarPuedeDarseDeBaja() devuelve TRUE si el plan no tiene entrenamientos asociados, y por lo tanto se lo puede eliminar.\
***Ejercicio Planificado (VO)***: Representa la inclusión de un ejercicio en un bloque del plan.\
Atributos: ejercicio, orden.\
***Prescripción semanal  (VO):*** Es la cantidad a realizar de cada ejercicio para una semana particular del plan.\
Atributos: series, cantidadObjetivo, rir, segundosDeDescanso, nroSemana\
***DiaDelPlan (entidad):*** Representa el bloque de fuerza para una de las jornadas de entrenamiento del plan.\
Atributos: id, orden, ejercicios.\
El atributo ejercicios contiene instancias de Ejercicio Planificado.\
Un plan se va armando y ajustando, y cada día se puede modificar por separado: se pueden agregar, quitar o reordenar sus ejercicios, así como cambiar su posición dentro del plan. A pesar de estas modificaciones, sigue siendo el mismo día del plan, por lo que necesita mantener su identidad. No existe fuera del agregado Plan, cuya raíz controla sus modificaciones y garantiza el cumplimiento de sus reglas.

Por otro lado tenemos el agregado Entrenamiento:\
***Entrenamiento (Aggregate root):*** Representa la visita de un alumno al gimnasio en un día particular para ejercitarse. Se asocia al plan vigente del alumno, que sirve como guía durante su registro, pero se arma libremente: el alumno puede omitir ejercicios planificados o hacer otros.\
Atributos: id, fecha, alumno, ejerciciosRealizados, Plan, comentario.\
***Ejercicio Realizado (Entidad)***: Representa la ejecución de un ejercicio dentro de un entrenamiento, con las series que el alumno completó.\
Atributos: id, ejercicio, series.\
***Serie (VO):*** representa una única ejecución de un ejercicio.\
Atributos: cantidad, peso.\
Lo que representa el atributo cantidad queda definido por la unidad del ejercicio, puede que sean repeticiones, minutos, etc. El peso es opcional y se carga según la realización del ejercicio lo amerite.

Tenemos también las entidades que representarán a los actores principales del sistema:

***Alumno:*** Representa la persona que entrena en el gimnasio y a quien van dirigidos los planes.\
Atributos: id, nombre, nroDocumento, fechaIngreso, fechaNacimiento, nroTelefono, activo(boolean), profesorAsignado, observaciones.\
Comportamientos principales: darDeBaja(), estaActivo(), puedeRegistrarEntrenamiento(), asignarProfesor(), desasignarProfesor(), elegibilidadParaPlan(), puedeSerConsultadoPor(), reactivar().\
El atributo observaciones es simplemente un comentario que le puede servir al profesor asignado para definir el plan.\
***Profesor:*** Representa a la persona que trabaja en el gimnasio y arma los planes.\
Atributos: id, nombre, fechaNacimiento, nroDocumento, nroTelefono, fechaIngreso, activo(boolean).\
Comportamientos principales: estaActivo(), asegurarPuedeRecibirAlumnos(), darDeBaja(), reactivar().

Estas entidades son raices de sus propios agregados.\
Finalmente tenemos entidades “de catálogo”, cada una de las cuales es raíz de su propio agregado.

***Objetivo Plan:*** Representa una clasificación de los planes según lo que se busca que el alumno logre.\
Atributos: id, nombre, descripción.\
***Material:*** Representa un material presente en el gimnasio que puede requerir un ejercicio.\
Atributos: id, nombre, descripcion.\
***Ejercicio:*** Representa la definición de un ejercicio que se puede realizar en el gimnasio, y que luego se incluye en planes y entrenamientos. Puede requerir o no material para su realización.\
Atributos: id, nombre, categoria, material, unidad, descripción, foto.\
***Categoria Ejercicio:*** Representa una clasificación del ejercicio según el objetivo del mismo.\
Atributos: id, nombre, descripcion.

***Unidad (Entidad):*** representa la medida que aplica a un ejercicio y permite indicar cuánto se debe realizar de este.\
Atributos: id, nombre, descripción.\
*Unidad*, *Objetivo Plan y Categoría Ejercicio* son entidades porque tienen identidad propia y son referenciadas por los ejercicios o los planes en lugar de copiarse como valores. Un mismo elemento puede ser compartido por múltiples objetos del dominio.\
Los elementos del catálogo tienen un nombre obligatorio y único dentro de su respectivo catálogo, sin distinguir mayúsculas y minúsculas. Dado que su administración queda fuera del alcance del MVP, se parte de datos previamente cargados que cumplen estas restricciones.

## Reglas de negocio

Las [reglas de negocio vigentes](Reglas%20de%20negocio.md) se mantienen en su documento normativo, con sus identificadores originales.

## Comportamientos del dominio

El sistema no solo guarda datos, también modela las acciones que realizan el profesor, el alumno y quien administra el gimnasio.

### Comandos

Los comandos cambian el estado del sistema. La raíz del agregado verifica sus invariantes antes de aceptar el cambio.

- Registrar un plan para un alumno, con sus bloques, la organización de ejercicios por día y las prescripciones semanales.
- Registrar un entrenamiento con los ejercicios y las series realizadas.
- Dar de alta, dar de baja y reactivar a alumnos y profesores. Asignar un profesor a un alumno que no tiene uno o cambiar el profesor de un alumno que ya lo tiene.

### Modelos de lectura

Las consultas no modifican el estado. Los modelos de lectura pueden combinar datos de varios agregados en una vista propia, sin cargar sus raíces y conservando las reglas de autorización.

- **Plan de un alumno:** permite al alumno y a su profesor asignado consultar el plan vigente con sus bloques, días y prescripciones.
- **Alumnos asignados:** permite al profesor consultar la información, el plan y el historial de entrenamientos de sus alumnos, con un filtro por estado.
- **Seguimiento de planes:** lista a los alumnos que no tienen un plan activo o cuyo plan está por terminar, para que el profesor sepa a quién prepararle uno nuevo.
- Historial de entrenamientos: muestra los entrenamientos realizados por un alumno y permite ver la última carga que usó en cada ejercicio.
- Asistencias: lista las fechas en que el alumno entrenó y cuenta los entrenamientos por semana o por mes en un período indicado.
- Récord y evolución por ejercicio: permiten ver el mejor desempeño del alumno en un ejercicio y cómo progresó en el tiempo. Ambos se basan en el concepto de mejor serie.

## Eventos de dominio

Se identifican los siguientes eventos de dominio:

- **Alumno dado de baja:** se dispara cuando el administrador da de baja a un alumno. Esto resulta en que el alumno deje de figurar en el seguimiento de planes, aunque el profesor al que está asignado puede continuar consultando su información, su plan y su historial de entrenamientos.
- **Alumno reactivado:** se dispara cuando el administrador reactiva a un alumno dado de baja. Esto resulta en que el alumno vuelva a figurar en el seguimiento de planes si no tiene plan.
- **Alumno reasignado a otro profesor:** se dispara cuando el administrador reasigna un alumno a otro profesor. Esto resulta en que el nuevo profesor pase a ser responsable del alumno y de su plan, y que el anterior deje de verlo entre sus alumnos.
- **Profesor dado de baja:** se dispara cuando el administrador da de baja a un profesor. Esto resulta en que los alumnos que tenía asignados queden sin profesor.

Se evitó incluir como eventos a los “CRUD disfrazado”, hechos que son operaciones de registro sin una reacción asociada dentro del dominio (registrar un plan, registrar un entrenamiento, alcanzar un récord), sus efectos (historial, asistencias, récord, seguimiento de planes) se obtienen simplemente mediante la consulta sobre los datos. Se conservaron únicamente los eventos que obligan al sistema a hacer algo o cambian quién se ve afectado.

Si en el futuro se incorporan notificaciones (por ejemplo, avisar al alumno de un récord o al profesor de un plan por vencer), estos hechos pasarían a ser eventos de dominio, ya que habría quien reaccione a ellos.

## Decisiones de Diseño

| Decisión | Opción elegida | Justificación |
| ----- | ----- | ----- |
| ¿Dónde viven las reglas de negocio? | En la entidad que tiene la información necesaria o en un servicio de dominio cuando la regla involucra más de un agregado o la entidad no tiene por sí sola todos los datos. | La regla debe vivir donde vive el conocimiento. Los servicios de dominio cubren las reglas que cruzan agregados (por ejemplo, la mejor serie de un alumno en un ejercicio). Nunca en controllers ni en las consultas, para evitar duplicar reglas. |
| ¿Se guardan o se calculan los datos derivados (récord, último peso, estado temporal del plan)? | Se calculan a partir de los datos existentes. Se guarda únicamente lo que es una decisión de una persona y no puede deducirse. | Un valor guardado puede quedar desactualizado, calculado siempre es consistente. Guardar récords y últimas cargas implicaría mantener una estructura adicional por alumno y ejercicio, con reglas para sincronizarla cada vez que se registra. Para el MVP, el costo computacional de calcularlos en cada consulta (por alumno, sobre un historial acotado) es menor que esa complejidad adicional. Si el historial creciera, la regla vive en un único lugar del dominio y guardar el valor sería un cambio local. |
| ¿Cómo se referencian los agregados entre sí? | Las referencias entre agregados se establecen únicamente a través de sus raíces, mediante una referencia al objeto, sin definir un atributo adicional para su identificador. No se mantienen referencias directas a entidades internas de otros agregados. Cada agregado se modifica únicamente a través de su propia raíz.  | Referenciar únicamente las raíces de los agregados permite preservar su encapsulación, evitando que otros agregados dependan directamente de su estructura interna. A su vez, centralizar las modificaciones a través de la raíz garantiza el control de sus invariantes. Se utiliza una única referencia por agregado relacionado, evitando representar de manera redundante una misma relación.  |
| ¿Cómo se modela la relación entre el entrenamiento y la planificación? | El entrenamiento se relaciona con el plan, sin establecer una asociación con un día o una semana particular. | El plan se concibe como una guía y no como una estructura que el alumno deba cumplir estrictamente. Un mismo entrenamiento puede incluir ejercicios de distintos días del plan, omitir algunos o incorporar otros. Por ello, asociarlo a un día y una semana particulares no necesariamente refleja cómo se llevó a cabo el entrenamiento. Además, conservar estas asociaciones no resulta necesario para las funcionalidades de seguimiento definidas para el MVP y condicionaría innecesariamente las modificaciones posteriores del plan.  |
| ¿Cómo se resuelve la baja de un profesor: evento o llamada directa? | Llamada directa dentro de un servicio, con el evento como concepto del dominio. | Evita infraestructura de publicación innecesaria para el MVP. Además, la llamada directa es transaccional: la baja y la desasignación ocurren juntas o ninguna. |
