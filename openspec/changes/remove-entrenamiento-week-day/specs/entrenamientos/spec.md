## ADDED Requirements

### Requirement: Conservar el entrenamiento asociado al plan sin semana ni día persistidos

El sistema SHALL guardar y recuperar un entrenamiento asociado a su plan sin requerir ni conservar un número de semana o de día del plan como datos propios del entrenamiento. La asociación al plan SHALL conservar sus condiciones actuales de obligatoriedad e integridad. Trazabilidad: RN-16 y HU 8, limitadas a la asociación al plan; la selección de día y semana como guía no se modifica.

#### Scenario: Persistir un entrenamiento sin números de semana y día

- **Given** un alumno y un plan existentes
- **When** se guarda y recupera un entrenamiento con fecha y plan, sin números de semana ni día
- **Then** el entrenamiento se recupera con el mismo alumno, fecha y plan
- **And** no conserva números de semana ni día como datos propios

#### Scenario: Mantener los entrenamientos existentes al actualizar

- **Given** un entrenamiento existente con números de semana y día, comentario, auditoría y ejercicios realizados
- **When** se actualiza la persistencia al modelo simplificado
- **Then** se eliminan exclusivamente los números de semana y día del entrenamiento
- **And** se conservan su identidad, fecha, alumno, plan, comentario, auditoría y ejercicios realizados

#### Scenario: Conservar la integridad de la asociación al plan

- **Given** la persistencia actualizada al modelo simplificado
- **When** se intenta guardar un entrenamiento sin plan o con un plan inexistente
- **Then** la persistencia rechaza la escritura
