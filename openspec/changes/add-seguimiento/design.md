# Design

## Context

El registro guarda el Entrenamiento al finalizar, con sus EjerciciosRealizados y Series. La fecha es un instante del servidor. El historial paginado carga planes y la última carga recupera una sola ejecución. Ambas consultas tienen una granularidad distinta de la necesaria para Seguimiento.

## Goals / Non-Goals

Calcular asistencias, récord y evolución bajo demanda. El frontend reutiliza la nómina de alumnos y la búsqueda por nombre del catálogo. Una misma respuesta alimenta la lista y el gráfico.

## Decisions

### Entrada y visibilidad

Registrar SeguimientoModule en AppModule, con un controller y tres casos de uso. Usar DTOs de ruta para alumnoId y para el par alumnoId y ejercicioId con conversión a número, entero y mínimo uno. Compartir el segundo DTO entre récord y evolución. En presentación, cada factory estática fromDto adapta la ruta y los filtros a la interfaz Query de la operación en domain/interfaces. El identificador del Usuario proviene de la sesión y se entrega por separado.

El controller exige `entrenamiento:consultar` mediante el guard global, además de la sesión. Cada caso de uso invoca `AuthorizeSeguimientoService` antes de consultar datos. Este colaborador de aplicación resuelve el actor con ResolveActorPerfilHelper y el titular con FindAlumnoByIdIncluyendoBajaUseCase, y comprueba titular?.puedeSerConsultadoPor(actor). La ausencia de titular o el rechazo producen el mismo error semántico de acceso. La regla permanece en Alumno; el servicio comparte únicamente la orquestación y el error entre las tres consultas. Se descarta repetir ese bloque o trasladar la regla a presentación. Retirar el permiso revoca el acceso sin esperar el vencimiento de la sesión y conservarlo nunca habilita datos ajenos.

### Datos y límites de módulos

Importar AlumnosModule, ProfesoresModule, EjerciciosModule y EntrenamientosModule. Récord y evolución usan FindEjercicioByIdUseCase de Ejercicios para resolver el ejercicio vigente. Entrenamientos exporta dos casos de uso internos para consultar fechas por alumno y período, y series por alumno y ejercicio con rango opcional. Reutilizar IEntrenamientoRepository y definir sus tipos de criterios y filas en dominio de Entrenamientos. El módulo propietario conserva el acceso al ORM. Se descarta crear un IReader por consulta porque el puerto existente cubre los datos del agregado.

El caso de uso de series expone la proyección `SerieRegistrada`, definida en el dominio de Entrenamientos para el contrato del repositorio. Seguimiento define SerieParaSeguimiento en su dominio con entrenamientoId, serieId, fecha, cantidad y peso. Los servicios y el mapper consumen este contrato propio. La proyección de Entrenamientos lo satisface estructuralmente. Así se conserva la candidata original y se evita que el dominio importe un caso de uso externo. Se descarta introducir un contrato en common porque expresa las necesidades del consumidor. Para el rango resuelto, ambos módulos usan `Periodo` de `common/domain/tiempo`. Los Query Objects de Seguimiento representan los pedidos de sus casos de uso, incluidos los criterios de agrupamiento que se aplican al calcular la respuesta.

La implementación proyecta fechas y, para series, identificadores de entrenamiento y serie, fecha del entrenamiento, cantidad y peso numérico nullable. Filtra las bajas de cada nivel y ordena por fecha, identificador de entrenamiento e identificador de serie ascendentes. `EntrenamientoQueryHelper` comparte la consulta base por alumno, la exclusión de entrenamientos dados de baja y los límites de fechas entre historial, fechas y series. El límite inferior comienza a medianoche argentina y el superior excluye la medianoche posterior al último día. Se evita paginar el historial o hidratar planes y ejercicios completos.

### Reglas y resultados

Los servicios de dominio de Seguimiento resuelven el rango con fechaHoyArgentina y construyen intervalos de calendario compartidos. La factory adapta datos y los DTO validan el formato. Traducir un rango efectivo invertido a 400. Asistencias devuelve fechas y, cuando se pide, agrupacion con desde, hasta y cantidad por intervalo recortado, incluidos los vacíos.

Un único selector de dominio aplica RN-41 en una pasada. Para comparar trata el peso ausente como cero y conserva el valor original de la serie elegida. Desempata por fecha del entrenamiento y luego por identificador de serie. Récord lo aplica al historial y evolución a cada entrenamiento. Evolución calcula primero las mejores series de los dos entrenamientos extremos. Luego aplica el mismo selector a las mejores series de cada semana o mes con datos. Cada punto agrupado agrega intervalo con desde y hasta en formato YYYY-MM-DD, inclusive, para la parte de la semana o del mes calendario comprendida dentro del filtro. La selección solo considera entrenamientos dentro del filtro. Obtener los extremos desde los puntos agrupados perdería sesiones. Los resultados de aplicación viven en application/results y Swagger describe los contratos en presentación.

## Risks / Trade-offs

La lectura histórica crece con las series de ese alumno y ejercicio. Registrar como deuda de rendimiento la evaluación de una lectura por lotes si el volumen lo justifica. Repetir la comparación en SQL introduciría otra implementación de RN-41.

## Testing

Probar en dominio calendario, empates, intervalos y extremos. Usar dobles para verificar la autorización previa y PostgreSQL real vía Testcontainers para fechas, bajas, filtros y respuestas HTTP. Trazar las pruebas a HU 11–13 y RN-34, RN-35, RN-40, RN-41 y RN-42.

## Migration Plan

Se usa el esquema vigente sin migraciones ni dependencias nuevas. Para revertir, retirar el registro de Seguimiento, las rutas y las lecturas internas añadidas en Entrenamientos.

### Lenguaje y comentarios del refinamiento

Usar mejor serie en tipos, mappers, Swagger, variables, comentarios y documentación vigente. Conservar las propiedades HTTP y el desempate actual por fecha e identificador. Los comentarios justifican la equivalencia del peso ausente con cero, la estabilidad del desempate y la selección de extremos antes del agrupamiento. Verificar con typecheck y pruebas existentes de dominio, aplicación e integración.
