# Design

## Context

El delta integrado `add-entrenamiento-queries` y sus pruebas exigen el estado activo del titular para historial y detalle. `ResolveActorPerfilHelper` resuelve por separado al Alumno o Profesor activo de la sesión. La RN-34 limita quién accede a la aplicación y la RN-35 permite que el profesor asignado consulte los entrenamientos aunque el titular esté dado de baja.

## Goals / Non-Goals

- Mantener un solo criterio de visibilidad para listado y detalle. El profesor con acceso conservado es el que sigue asignado al alumno dado de baja.
- Conservar el contrato de sesión, permiso, pertenencia, respuesta y paginación de las consultas. Última carga continúa resolviendo al Alumno activo de la sesión.

## Decisions

1. Quitar la exigencia de titular activo de `ConsultaEntrenamientosValidator`. El validador sigue rechazando un titular ausente y un actor sin relación con él. Se descarta reemplazarlo con una excepción especial en cada ruta porque ambas comparten la misma regla de visibilidad.
2. En `ListEntrenamientosUseCase`, reutilizar `FindAlumnoByIdIncluyendoBajaUseCase`, que trae al titular con su profesor asignado. La búsqueda actual aplica el filtro de bajas antes de validar. Se descarta cambiar el filtro global o el contrato de la búsqueda habitual porque afectaría otros flujos de Alumnos.
3. En `FindEntrenamientoByIdUseCase`, conservar la carga del titular y de su profesor junto al entrenamiento y autorizar antes de resolver las fotos. La prueba HTTP con baja lógica y PostgreSQL verifica que la consulta sigue encontrando ese entrenamiento.
4. Actualizar el criterio de baja de la HU 9 y retirar el caso de prueba anterior que exigía bloquear al profesor asignado. El delta modifica el requisito de `entrenamientos` introducido por `add-entrenamiento-queries`, que tendrá que estar sincronizado en la especificación principal antes del archivado de este cambio.

## Risks / Trade-offs

- Incluir al alumno dado de baja para resolver la autorización puede exponer el historial si se omite la comprobación de asignación. Se prueba el rechazo a un profesor activo ajeno en ambas rutas.
- La restricción de perfil activo pertenece al actor. Se verifica el rechazo del titular inactivo aunque presente una sesión previa.

## Migration Plan

Cambian los casos de uso y las pruebas de Entrenamientos. Alumnos aporta una operación ya existente. El esquema y las entidades permiten este acceso con los datos actuales. Revertir el cambio vuelve a aplicar el bloqueo anterior sobre las mismas filas.

## Estrategia de pruebas

Verificar el validador con titular dado de baja y actores asignados y ajenos. Comprobar los dos caminos HTTP con PostgreSQL real y conservar la cobertura de permisos, acceso propio y última carga. Confirmar que se devuelve un registro histórico ya existente, con su identidad y contenido.
