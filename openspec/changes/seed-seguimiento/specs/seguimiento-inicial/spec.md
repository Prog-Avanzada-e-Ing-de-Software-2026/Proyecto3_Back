## ADDED Requirements
### Requirement: Preparar datos manuales de seguimiento
El seed SHALL reproducir las fechas argentinas, las asignaciones, los ejercicios y cada serie de la matriz SEG para las HU 11 a 13.
#### Scenario: Primera carga
- **Given** una base de desarrollo con identidad, administrador activo y catálogo preparado
- **When** se ejecuta `yarn db:seed seguimiento`
- **Then** Juan tiene a Alex y Pedro, Marcos a Ale y Lucas carece de profesor e historial
- **And** Alex tiene las 50 sesiones E01–E50, Pedro y Ale dos cada uno, y Laura conserva el historial especificado de Bruno dado de baja
- **And** la carga de 120 kg por ocho repeticiones queda disponible como entrada manual para finalizar, fuera del historial inicial
#### Scenario: Reejecución y conflictos
- **Given** un lote cargado o un identificador que pertenece a datos ajenos
- **When** se repite el seed
- **Then** el lote completo se reconoce sin duplicados y una colisión aborta la transacción sin modificar los datos previos
