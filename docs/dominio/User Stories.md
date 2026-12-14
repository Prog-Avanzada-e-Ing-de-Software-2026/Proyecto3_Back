# Historias de usuario

## Historial de versiones

| Versión | Autores                                                                                                | Descripción de la versión                                                                                                                                                                                                                                                      | Fecha de finalización |
| :------ | :----------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------- |
| 0.1     | Correa, Valentin; Gómez Ferrero, Andrés ; Letona, Mateo; Liendo Ortiz, Agustín; Wursten Gill, Santiago | Borrador inicial creado para distribución y revisión.                                                                                                                                                                                                                          | 27/10/26              |
| 1.0     | Correa, Valentin; Gómez Ferrero, Andrés ; Letona, Mateo; Liendo Ortiz, Agustín; Wursten Gill, Santiago | Historias estimadas y refinadas, definiendo claramente los criterios para comenzar la implementación.                                                                                                                                                                          | 28/10/26              |
| 1.1     | Wursten Gill, Santiago                                                                                 | Se documenta la escala de estimación en _story points_ y se aclara el criterio para agrupar las operaciones del catálogo y separar las historias de alumnos y profesores. Se ajustaron los criterios de aceptación de las HU 6, 8 y 9 según los cambios del modelo de dominio. | 28/11/26              |
| 1.2     | Wursten Gill, Santiago                                                                                 | Se refinan y completan las HU necesarias para administrar perfiles de profesor y alumno.                                                                                                                                                                                       | 7/12/26               |
| 1.3     | Wursten Gill, Santiago                                                                                 | Se ajusta el alcance del MVP excluyendo la administración del catálogo y se refinan criterios de aceptación.                                                                                                                                                                   | 13/12/26              |
| 1.3.1   | Sincronización documental                                                                               | Se sincroniza el documento con la versión final 1.3: quedan 26 HU vigentes, se retiran de la sección vigente las HU de administración del catálogo y se eliminan los duplicados de HU 30 y HU 31.                                                                            | 14/12/26              |

## Introducción

Se detallan en esta sección las Historias de Usuario (US) derivadas a partir del análisis de dominio planteado para este proyecto. El contenido se organiza por área o módulo funcional.

La gestión del backlog, incluyendo la priorización de las historias de usuario, se realiza mediante el gestor de proyecto.

## Aclaraciones

_**Aclaración sobre las búsquedas por nombre:**_ toda búsqueda por nombre del sistema se realiza por coincidencia parcial, es decir, se listan los elementos cuyo nombre contiene el texto ingresado, sin distinguir mayúsculas de minúsculas y sin ser sensible a acentos. La búsqueda no se ejecuta a medida que el usuario escribe, sino únicamente cuando presiona Enter. Si no se encuentran coincidencias, el sistema debe informarlo.

_**Escala de estimación:**_ Las historias se estimaron en _story points_ mediante _Planning Poker_. Como referencia se utilizó la escala de cartas 0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40 y 100. Se tomó “Consultar mis alumnos” (HU 22), estimada en 1 punto, como historia de referencia para comparar el esfuerzo relativo.

La administración del catálogo queda fuera del alcance del MVP 1.0. La consulta y selección de los datos de catálogo previamente cargados se conserva en las historias que la necesitan.

## Planes

### HU 1 - Registrar plan de entrenamiento

Como profesor, quiero registrar un plan de entrenamiento para un alumno, organizando los entrenamientos por día e indicando su progresión semanal, para que el alumno sepa qué ejercicios realizar y cómo avanzar.

**Estimación:** 5 story points.

#### Criterios de aceptación

- Se deben poder seleccionar ejercicios previamente cargados para incluirlos en el plan.
- El sistema debe permitir registrar planes únicamente a usuarios con rol profesor.
- El sistema debe permitir buscar por nombre y seleccionar al alumno entre los alumnos asignados al profesor.
- El sistema debe permitir indicar fecha de inicio y cantidad de semanas, con una duración de entre 4 y 12 semanas.
- El sistema debe mostrar la fecha de fin del plan, calculada a partir de la fecha de inicio y la cantidad de semanas.
- El sistema debe exigir un objetivo, seleccionado del catálogo de objetivos de plan.
- El sistema debe exigir al menos un ejercicio en el bloque de movilidad y al menos uno en el de core.
- Se debe tener un único bloque de core y un único bloque de movilidad para todo el plan.
- El sistema debe permitir definir entre 1 y 5 días, cada uno con un bloque de fuerza de al menos un ejercicio.
- El sistema debe permitir indicar el orden de los ejercicios dentro de cada bloque.
- El sistema no debe permitir repetir un ejercicio dentro del mismo día del plan, considerando sus tres bloques.
- El sistema debe exigir una prescripción semanal (series, cantidad objetivo, RIR y segundos de descanso) por cada semana del plan, la cual aplica a todos los ejercicios.
- El sistema debe permitir dejar opcionalmente un comentario para realizar aclaraciones.
- El sistema no debe permitir que las fechas del plan se solapen con las de otro plan del alumno, pero sí aceptar planes futuros.
- El sistema debe asignar automáticamente el número de plan.
- El sistema debe indicar la fecha de registro y el profesor del plan.
- El sistema debe permitirle al profesor crear el plan desde cero o copiar un plan de los alumnos que tenga asignados, y permitir editar los datos copiados antes de guardar.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.
- El sistema debe informar que el plan fue registrado correctamente.

### HU 3 - Consultar plan

Como alumno o profesor, quiero consultar el plan de entrenamiento de un alumno, para conocer qué ejercicios y progresión corresponden en cada día.

**Estimación:** 2 story points.

#### Criterios de aceptación

- El sistema debe mostrar el plan que abarca la fecha actual.
- El sistema debe mostrar objetivo, fechas de inicio, fin y registro, número de plan, bloques de movilidad y core, un bloque de fuerza por día (con sus ejercicios en orden) y las prescripciones semanales.
- Si no existe un plan vigente, el sistema debe informarlo.
- Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.
- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.
- Solo alumnos o profesores activos pueden consultar planes.

### HU 4 - Consultar historial de planes

Como alumno o profesor, quiero consultar el historial de planes de un alumno, para conocer los planes que tuvo, su objetivo y cómo fueron cambiando a lo largo del tiempo.

**Estimación:** 2 story points.

#### Criterios de aceptación

- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- Solo alumnos o profesores activos pueden consultar planes.
- El sistema debe listar todos los planes del alumno (finalizados, vigente y futuros), ordenados por fecha de inicio del más reciente al más antiguo.
- El sistema debe mostrar, por cada plan, número de plan, fechas de inicio y fin, objetivo, profesor que lo armó y situación (finalizado, vigente o futuro).
- El sistema debe usar paginación, trayendo inicialmente de a 10 planes.
- El sistema debe permitir ver el detalle de cualquier plan del listado, con la misma información que “Consultar plan de entrenamiento”.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.
- Si el alumno no tiene planes, el sistema debe informarlo.

### HU 5 - Consultar alumnos sin plan o plan por terminar

Como profesor, quiero consultar qué alumnos no tienen plan o lo están por terminar, para anticiparme y armarles uno nuevo a tiempo.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe listar a los alumnos activos del profesor que no tienen un plan vigente.
- El sistema debe listar a los alumnos activos del profesor cuyo plan vigente termina dentro de los próximos N días (7 por defecto), pudiendo seleccionar el valor de N. No debe incluir a alumnos con un plan posterior ya cargado con fecha de inicio en la semana próxima a la finalización de su plan vigente.
- El sistema no debe incluir a alumnos dados de baja.
- El sistema debe indicar para cada alumno si está “sin plan” o “por terminar” y, en ese caso, la fecha de fin.
- Si no hay alumnos en esas condiciones, el sistema debe informarlo.

### HU 6 - Modificar plan

Como profesor, quiero modificar el plan de un alumno, para ajustarlo cuando cambian sus necesidades o hay errores.

**Estimación:** 2 story points.

#### Criterios de aceptación

- El sistema debe permitir al profesor seleccionar un plan de uno de sus alumnos para modificarlo.
- El sistema debe permitir modificar fechas de inicio y fin, objetivo, bloques, días y prescripciones, aplicando las mismas validaciones que al registrar.
- El sistema no debe permitir modificar un plan finalizado (con fecha de fin anterior a hoy).
- El sistema no debe permitir cambiar el alumno ni el número del plan.
- El sistema debe conservar sin cambios los entrenamientos ya registrados.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.
- El sistema debe informar que el plan fue modificado correctamente.

### HU 7 - Eliminar plan

Como profesor, quiero eliminar un plan cargado que todavía no fue utilizado, para mantener solo los planes necesarios que corresponden a cada alumno sin afectar el historial de entrenamientos.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir al profesor seleccionar un plan de uno de sus alumnos para eliminarlo, pudiendo buscarlo por nombre del alumno.
- El sistema debe solicitar confirmación antes de eliminarlo.
- El sistema debe impedir la eliminación de un plan con entrenamientos asociados.

## Entrenamiento

### HU 8 - Registrar entrenamiento

Como alumno, quiero registrar un entrenamiento con los ejercicios y series que realicé, para dejar constancia de lo que hice y poder ver mi evolución.

**Estimación:** 5 story points.

#### Criterios de aceptación

- El sistema debe permitir registrar entrenamientos solo a alumnos activos.
- El sistema debe asignar al entrenamiento la fecha actual, sin permitir modificarla.
- Si el alumno tiene un plan vigente, el sistema debe asociar el entrenamiento a ese plan y permitir seleccionar un día y una semana como guía durante su registro, sin conservar dicha selección en el entrenamiento finalizado.
- Si el alumno no tiene plan vigente, el sistema no debe permitir registrar el entrenamiento.
- El sistema debe ofrecer como guía los ejercicios del día elegido (movilidad, core y fuerza) con la prescripción de la semana correspondiente.
- El sistema debe permitir registrar cualquier ejercicio del catálogo, esté o no en el plan.
- No debe exigirse que se registren todos los ejercicios del día.
- El sistema no debe permitir repetir un ejercicio dentro del mismo entrenamiento.
- El sistema debe permitir cargar, por ejercicio, una o más series con cantidad (mayor o igual a 1) y peso opcional (mayor o igual a 0).
- El sistema debe permitir corregir o completar series y ejercicios mientras el entrenamiento esté en curso.
- El sistema debe mostrar la última carga usada en un ejercicio al agregarlo al entrenamiento.
- El sistema debe permitir agregar un comentario opcional.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.
- El sistema debe exigir, para finalizar, al menos un ejercicio realizado y que cada uno tenga al menos una serie.

### HU 9 - Consultar el historial de entrenamientos

Como alumno o profesor, quiero consultar el historial de entrenamientos de un alumno, para hacer seguimiento de lo que se realizó y en qué fecha.

**Estimación:** 2 story points.

#### Criterios de aceptación

- Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.
- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- El sistema debe listar los entrenamientos del alumno ordenados del más reciente al más antiguo, indicando la fecha y el plan asociado.
- El sistema debe permitir ver el detalle de un entrenamiento: ejercicios, series (cantidad y peso) y comentario.
- El sistema debe permitir seleccionar un rango de fechas para acotar el listado.
- El sistema debe usar paginación, trayendo inicialmente de a 10 entrenamientos.
- Si no hay entrenamientos, el sistema debe informarlo.
- Donde se muestre un ejercicio, el sistema debe permitir ver su foto cuando la tenga.

### HU 10 - Consultar última carga usada en un ejercicio

Como alumno, quiero ver la última carga que usé en un ejercicio, para saber con qué peso o cantidad seguir al entrenar.

**Estimación:** 0,5 story points.

#### Criterios de aceptación

- El sistema debe permitir seleccionar un ejercicio del catálogo, con búsqueda por nombre.
- El sistema debe mostrar fecha y series (cantidad y peso) de la última vez que se realizó el ejercicio en un entrenamiento.
- Si el ejercicio nunca fue realizado, el sistema debe informarlo.

## Seguimiento

### HU 11 - Consultar historial de asistencias

Como alumno o profesor, quiero consultar las fechas en que un alumno entrenó y la cantidad de entrenamientos por semana o mes en un período, para evaluar su constancia.

**Estimación:** 1 story point.

#### Criterios de aceptación

- Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.
- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- El sistema debe exigir un período (fecha desde y hasta, con desde menor o igual a hasta).
- La fechaHasta debe ser por defecto la fecha actual y la fechaDesde debe ser por defecto la de hace un mes.
- El sistema debe listar las fechas en que el alumno realizó entrenamientos finalizados dentro del período.
- El sistema debe permitir elegir agrupar por semana o por mes y mostrar la cantidad de entrenamientos en cada una, incluyendo las que tienen cero.
- La cantidad de entrenamientos por semana o mes debe poder verse como lista o como gráfica.
- Si no hay entrenamientos en el período, el sistema debe informarlo.
- Las fechas y los intervalos se presentan del más antiguo al más reciente, tanto en la lista como en el gráfico.

### HU 12 - Consultar record histórico por ejercicio

Como alumno o profesor, quiero ver el récord histórico de un alumno en un ejercicio, para conocer su mejor marca y motivar su progreso.

**Estimación:** 1 story point.

#### Criterios de aceptación

- Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.
- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- El sistema debe permitir seleccionar un ejercicio del catálogo, buscando por nombre.
- El sistema debe mostrar la mejor serie de todo el historial (cantidad, peso y fecha).
- Para ejercicios con peso, la mejor serie es la de mayor peso y, si empatan, la de mayor cantidad. Para ejercicios sin peso, la de mayor cantidad.
- Si hay empate total, el sistema debe mostrar la más antigua.
- Si el alumno nunca realizó el ejercicio, el sistema debe informarlo.

### HU 13 - Consultar evolución por ejercicio

Como alumno o profesor, quiero ver la evolución de un alumno en un ejercicio durante un período, para saber si está progresando.

**Estimación:** 3 story points.

#### Criterios de aceptación

- Si el usuario es alumno, el sistema debe mostrar únicamente su propia información.
- Si el usuario es profesor, el sistema debe permitirle seleccionar primero a uno de sus alumnos asignados.
- El sistema no debe permitir acceder a información de un alumno a otro alumno ni a un profesor que no lo tenga asignado.
- El sistema debe permitir seleccionar un ejercicio, buscándolo por nombre, y un período (fecha desde y hasta).
- La fecha hasta es por defecto la fecha actual y la fecha desde es por defecto 6 meses antes de la fecha actual.
- El sistema debe permitir consultar la evolución de un ejercicio sin agrupamiento, por semana o por mes. Sin agrupamiento (opción predeterminada), se muestra la mejor serie del ejercicio en cada entrenamiento. Si se agrupa por semana o por mes, se muestra la mejor serie del ejercicio entre todos los entrenamientos de esa semana o de ese mes. En todos los casos, las marcas se presentan en orden cronológico (más antiguo a más reciente) con su fecha, cantidad y peso.
- Las semanas se cuentan de lunes a domingo y los meses corresponden a meses calendario. Solo se muestran las semanas o los meses con al menos un entrenamiento registrado que incluya el ejercicio.
- El sistema debe mostrar la variación entre la primera y la última mejor serie del período.
- Si no hay registros en el período, el sistema debe informarlo.
- Las mejores series resultantes de la consulta de evolución deben poder visualizarse en formato de lista o de gráfico.

## Usuarios y Autenticación

### HU 14 - Iniciar sesión

Como usuario, quiero iniciar sesión en el sistema, para acceder a las funciones que corresponden a mi rol.

**Estimación:** 2 story points.

#### Criterios de aceptación

- El sistema debe permitir iniciar sesión con email y contraseña.
- Ante credenciales inválidas, el sistema debe informarlo sin indicar cuál de los dos datos falló.
- El sistema no debe permitir iniciar sesión a un profesor ni a un alumno dado de baja.
- Al conceder el acceso se debe redirigir a la página principal, donde se debe mostrar solo las funciones correspondientes al rol del usuario.
- El sistema debe permitir cerrar sesión.

### HU 15 - Restaurar contraseña

Como usuario, quiero restaurar mi contraseña, para recuperar el acceso si la olvido.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir solicitar la restauración indicando el email.
- El sistema debe informar el resultado sin revelar si el email está registrado.
- El sistema debe permitir definir una nueva contraseña mediante un enlace o código de un solo uso con vencimiento que se envía al mail del usuario.
- El sistema debe invalidar el enlace o código después de usarlo.
- El sistema no debe aplicar la restauración a usuarios dados de baja que no puedan iniciar sesión.

## Alumnos y profesores

### HU 16 - Dar de alta alumno

Como administrador, quiero dar de alta a un alumno, para que pueda acceder al sistema y comenzar a entrenar con seguimiento.

**Estimación:** 2 story points.

#### Criterios de aceptación

- El sistema debe permitir dar de alta un alumno indicando nombre, fecha nacimiento, número de documento, número de teléfono, y email (obligatorios) y observaciones (opcional).
- El sistema debe exigir un profesor asignado, seleccionado entre profesores activos, buscando por nombre.
- El sistema debe rechazar un email ya usado por otro usuario.
- Se deben rechazar emails y números de teléfonos inválidos.
- Se debe rechazar a un alumno con número de documento ya registrado.
- El sistema debe asignar la fecha de ingreso (por defecto, la actual) y dejar al alumno activo.
- El sistema debe crear el usuario del alumno y generar una credencial inicial que sea su documento.
- El sistema debe informar que el alumno fue registrado correctamente.

### HU 17 - Dar de alta profesor

Como administrador, quiero dar de alta a un profesor, para que pueda gestionar los planes y el seguimiento de sus alumnos.

**Estimación:** 2 story points.

#### Criterios de aceptación

- El sistema debe permitir dar de alta un profesor indicando nombre, número de documento, número de teléfono, fecha de nacimiento y email (obligatorios).
- El sistema debe rechazar un email ya usado por otro usuario.
- El sistema debe rechazar un profesor con número de documento ya registrado.
- El sistema debe asignar la fecha de ingreso (por defecto, la actual) y dejar al profesor activo.
- El sistema debe crear el usuario del profesor y generar una credencial inicial que sea su documento.
- El sistema debe informar que el profesor fue registrado correctamente.

### HU 18 - Modificar alumno

Como administrador, quiero modificar los datos de un alumno, para mantener su información actualizada y corregir errores.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir buscar por nombre y seleccionar un alumno existente para modificarlo.
- El sistema debe permitir modificar nombre, email, fecha nacimiento, número de documento, número de teléfono, fecha de ingreso y observaciones.
- El sistema no debe permitir cambiar el profesor desde esta función.
- El sistema debe validar que nombre, fecha nacimiento, número de documento, número de teléfono y email sean obligatorios.
- El sistema debe validar que el email no pertenezca a otro usuario ni que exista otro alumno con igual número de documento.
- El sistema debe informar que el alumno fue modificado correctamente.

### HU 19 - Modificar profesor

Como administrador, quiero modificar los datos de un profesor, para mantener su información actualizada y corregir errores.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir buscar por nombre y seleccionar un profesor existente para modificarlo.
- El sistema debe permitir modificar nombre, email, fecha nacimiento, número de documento, número de teléfono y fecha de ingreso.
- El sistema debe validar que nombre, fecha nacimiento, número de documento, número de teléfono y email sean obligatorios.
- El sistema debe validar que el email no pertenezca a otro usuario ni que exista otro profesor con igual número de documento.
- El sistema debe informar que el profesor fue modificado correctamente.

### HU 20 - Dar de baja alumno

Como administrador, quiero dar de baja a un alumno, para que deje de operar en el sistema sin perder su historial.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir seleccionar un alumno activo para darlo de baja.
- El sistema debe solicitar confirmación.
- El sistema debe conservar el historial de entrenamientos y los planes del alumno.
- El sistema debe informar que el alumno fue dado de baja correctamente.

### HU 21 - Dar de baja profesor

Como administrador, quiero dar de baja a un profesor, para que deje de operar en el sistema resguardando la continuidad de sus alumnos.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir seleccionar un profesor activo para darlo de baja.
- El sistema debe solicitar confirmación, indicando cuántos alumnos quedarán sin profesor.
- El sistema debe dejar sin profesor asignado a los alumnos del profesor, quedando disponibles para ser reasignados.
- El sistema debe informar que el profesor fue dado de baja correctamente.

### HU 22 - Consultar mis alumnos

Como profesor, quiero consultar mis alumnos, para acceder a su información, su plan y su historial de entrenamientos.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe listar los alumnos asignados al profesor, permitiendo incluir o filtrar por alumnos activos e inactivos.
- El sistema debe mostrar, como mínimo, nombre y observaciones de cada alumno.
- El sistema debe permitir buscar al alumno por nombre.
- El sistema debe permitir acceder desde el alumno a su plan y a su historial de entrenamientos.
- Si el profesor no tiene alumnos, el sistema debe informarlo.

### HU 23 - Asignar el profesor de un alumno

Como administrador, quiero asignar o cambiar el profesor de un alumno, para que tenga un responsable de su seguimiento.

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe permitir al administrador seleccionar un alumno activo y asignarle un profesor activo.
- El sistema debe permitir asignar un profesor a un alumno sin profesor y cambiar el profesor asignado a un alumno que ya tiene uno.
- El sistema debe permitir buscar profesores activos por nombre y mostrar los resultados paginados, con 10 profesores por página de forma predeterminada.
- Si el alumno ya tiene profesor, muestra el profesor actual y el nuevo antes de confirmar.
- El sistema debe conservar los planes y entrenamientos del alumno sin cambios.
- El sistema debe informar que la asignación fue realizada correctamente.

### HU 24 - Reactivar alumno

Como administrador, quiero reactivar a un alumno dado de baja, para que retome su entrenamiento conservando su historial.

**Estimación:** 0,5 story points.

#### Criterios de aceptación

- El sistema debe permitir seleccionar un alumno dado de baja para reactivarlo.
- Al momento de reactivarlo, si el alumno tiene un profesor asignado y este sigue activo, el sistema debe conservar esa asignación. En cualquier otro caso, el alumno debe quedar sin profesor.
- Al confirmar la reactivación, el sistema debe reactivar el perfil del alumno y su cuenta de usuario existente en la misma operación.
- El sistema debe informar que el alumno fue reactivado correctamente.

### HU 31 - Reactivar profesor

Como administrador, quiero reactivar a un profesor dado de baja para que pueda volver a operar en el sistema con su cuenta existente.

**Estimación:** 0,5 story points.

#### Criterios de aceptación

- El sistema debe permitir seleccionar un profesor dado de baja para reactivarlo.
- Al confirmar la reactivación, el sistema debe reactivar el perfil del profesor y su cuenta de usuario existente en la misma operación.
- El sistema debe informar que el profesor fue reactivado correctamente.

### HU 25 - Consultar nómina de alumnos

Como administrador, quiero consultar el listado de alumnos con su estado y profesor asignado, para ubicar al alumno sobre el que necesito operar (modificarlo, darlo de baja, reactivarlo o reasignarlo).

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe listar los alumnos mostrando sus datos (nombre, número de documento, número de teléfono, fecha de nacimiento, fecha ingreso, observaciones, e email), profesor asignado y estado (activo o de baja).
- El sistema debe permitir filtrar por estado, por si tiene o no profesor asignado, y buscar por nombre.
- El sistema debe permitir seleccionar desde el listado al alumno para modificarlo, darlo de baja, reactivarlo o asignarle/reasignarle un profesor.
- Si no hay resultados, el sistema debe informarlo.
- El sistema debe usar paginación, mostrando por defecto páginas de 10 elementos y permitiendo modificar esa cantidad.

### HU 30 - Consultar nómina de profesores

Como administrador, quiero consultar el listado de profesores con su estado, para ubicar al profesor sobre el que necesito operar (modificarlo, darlo de baja o reactivarlo).

**Estimación:** 1 story point.

#### Criterios de aceptación

- El sistema debe listar los profesores mostrando sus datos (nombre, número de documento, número de teléfono, fecha de nacimiento, fecha ingreso e email), cantidad de alumnos activos y estado (activo o de baja).
- El sistema debe permitir filtrar por estado y buscar por nombre.
- El sistema debe permitir seleccionar desde el listado al profesor para modificarlo, darlo de baja o reactivarlo.
- Si no hay resultados, el sistema debe informarlo.
- El sistema debe usar paginación, mostrando por defecto páginas de 10 elementos y permitiendo modificar esa cantidad.
