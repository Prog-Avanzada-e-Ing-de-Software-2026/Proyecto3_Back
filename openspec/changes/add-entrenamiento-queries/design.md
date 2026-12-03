# Design

## Context

La cookie de sesión identifica al Usuario. Alumno y Profesor tienen perfiles propios. Entrenamiento ya guarda la fecha, el titular, el plan y los ejercicios realizados con sus series.

## Goals / Non-Goals

Exponer perfil propio, historial, detalle y última carga con validación y Swagger. Historial y detalle aceptan el Alumno titular o el Profesor asignado. La selección de alumnos asignados de HU 22 queda como operación independiente.

## Decisions

### Identidad y autorización

Alumnos y Profesores exportan sus respectivas búsquedas de perfil activo por Usuario. Las búsquedas devuelven null cuando el perfil no está disponible. Los casos de uso de historial y detalle llaman al helper común `ResolveActorPerfilHelper` para convertir el Usuario de sesión en uno de esos perfiles. `EntrenamientosModule` registra el helper e importa Alumnos y Profesores para resolver sus dependencias. La última carga busca únicamente el perfil de Alumno. El perfil propio sigue usando `GET /api/alumnos/me`.

Los tres endpoints de Entrenamientos requieren `entrenamiento:consultar`, asignable al rol con el flujo existente de permisos. Un validador de dominio comprueba que el titular esté vigente y que el actor sea ese Alumno o su Profesor asignado. La consulta de detalle busca por identificador y trae en la misma lectura al alumno titular, su asignación y los datos del entrenamiento. El caso de uso valida el acceso antes de firmar fotos o construir la respuesta.

### Repositorio, fechas y respuesta

`IEntrenamientoRepository` vive en `domain/interfaces/` y recupera entidades. En historial devuelve los entrenamientos paginados y el total filtrado. Los casos de uso invocan los mappers de aplicación y construyen el resultado y su página. Las consultas cargan las relaciones que usa cada operación.

El DTO común conserva `fechaDesde` y `fechaHasta`. La factory del historial entrega `desde` y `hasta` como días inclusivos del calendario de Argentina. En PostgreSQL se filtra desde el inicio del primer día hasta antes del inicio del día siguiente al último día. La zona `America/Argentina/Buenos_Aires` es explícita y el predicado compara sobre la fecha del entrenamiento.

### Última carga y fotos

Entrenamientos pregunta a Ejercicios si el ejercicio sigue disponible. Recupera la última ejecución del alumno por fecha e identificador descendentes, y carga la ejecución con todas sus series. La respuesta contiene la fecha y las series, o una carga nula si todavía no lo hizo.

El catálogo y el detalle comparten `ResolveFotoUrl`, que firma la clave presente. Ambos se componen desde el `AppModule` de la API. La configuración S3 ya forma parte del arranque de ese módulo desde la integración del catálogo.

## Risks / Trade-offs

- Los roles existentes requieren la asignación de `entrenamiento:consultar` mediante la operación de roles.
- El detalle se carga en una lectura. La autorización precede a la firma de las fotos y a la proyección de salida.
- La consulta de última carga determina primero la ejecución y carga todas las series en una consulta posterior.

## Testing

Integración HTTP con PostgreSQL para perfil, propiedad, asignación del profesor, paginación, rangos y última carga. S3Mock verifica que la URL firmada devuelva el contenido cargado y que los ejercicios sin foto tengan una respuesta nula. El validador reutiliza sus casos unitarios para la pertenencia.

## Migration Plan

Alumnos, Profesores, Entrenamientos y Ejercicios usan el esquema vigente. Para revertir el cambio se retiran las rutas y el cableado de lectura introducidos.
