**detalleDiaPlan:**

(ejercicio + orden) puede ser un value object dentro del Día.-> value object

**Semana (VO):** → nombre alternativo: "Prescripción semanal"

├─ series

├─ cantidad objetivo (rango + unidad)

├─ RIR

└─ descanso?

**DiaDelPlan:**

sería como un detalle del plan, los ejercicios para un día particular, le pongo este nombre por DDD.

**Prescripciones semanales:**

└─ semanas: [Prescripción semanal, ...] ← posición 1 = semana 1, etc.

**PLAN:**

Conjunto de ejercicios, divididos en movilidad, core y fuerza, que guiará el entrenamiento de un alumno.

**ObjetivoPlan:**

Clasificación de los planes.

**Material:**

Se refiere a la máquina o elemento (mancuerna, barra, etc.) que se requiere para hacer un ejercicio y le sirve al alumno para saber qué necesita para hacer el ejercicio.

**Ejercicio:**

Se refiere a la definición de un ejercicio que se puede hacer, no su ejecución. Puede requerir o no material.

**CategoriaEjercicio**

**Unidad:**

Repeticiones, minutos, kilómetros, etc. Es en lo que se mide un ejercicio.

**Catálogo:**

Conjunto de datos maestros precargados. Su administración queda fuera del alcance del MVP; las funcionalidades que los usan pueden consultarlos y seleccionarlos.

**Entrenamiento:**

Representa la visita al gimnasio de un alumno en un día particular para ejercitarse.

Puede incluir un comentario opcional del alumno sobre el entrenamiento.

**EjercicioRealizado:**

Apunta solo al ejercicio del catálogo, no a un ejercicio de un plan.

**Serie(VO):**

Ejecución de un ejercicio, representa una única ejecución con una cierta cantidad y un peso opcional.

**Cantidad:**

La cantidad de una Serie se interpreta según la Unidad del Ejercicio: repeticiones, segundos, metros u otra medida.
