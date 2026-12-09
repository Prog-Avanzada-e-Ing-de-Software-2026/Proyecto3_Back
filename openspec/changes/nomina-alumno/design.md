# Design

## Context

La nómina administrativa (HU 25) y la consulta de alumnos asignados (HU 22) comparten entidad, pero no alcance, permiso ni respuesta. La HU 25 usa datos existentes de `Alumno`, `Usuario` y `Profesor`, sin cambiar su modelo.

## Decisions

- Agregar `ListAlumnosNominaUseCase` a `AlumnosModule`. Recibe `ListAlumnosNominaDto`, que extiende `PaginationDto`, como entrada de solo lectura. Valida los filtros booleanos como literales en el DTO; el caso de uso traduce los valores a criterios y no pasa el DTO a persistencia. No agregar un selector de alcance a la HU 22 ni un Query Object que solo delegue.
- Reutilizar `IAlumnoRepository` con `listAlumnosNomina`; los tipos de entrada y salida del puerto viven en `domain/interfaces/`. Como excepción puntual solicitada para HU 25 a la ubicación de consultas complejas, la proyección queda en `MikroOrmAlumnoRepository` y no en un adaptador de `infrastructure/queries/`. Se seleccionan solo los campos requeridos, sin hidratar los tres agregados ni cambiar el SQL.
- El repositorio devuelve `Page<AlumnoNominaData>` con los datos planos de asignación. El caso de uso aplica `mapPage` con `toAlumnoNomina` para armar `profesorAsignado` como resumen o `null`, sin recalcular la paginación.
- Proyectar el email del Usuario incluso si está dado de baja, y usar una unión izquierda con Profesor para no perder alumnos sin asignación. Filtrar por `Alumno.activo` y por nulidad de la relación, no por el estado de Usuario o de Profesor. Limitar cualquier excepción a la baja lógica a esta lectura.
- Reutilizar `PartialMatchQueryHelper`, `PaginationQueryHelper` y `toPage`. El adaptador aplica los mismos filtros al resultado y al conteo, y ordena por nombre e identificador; la paginación se ejecuta en PostgreSQL. Documentar el sobre y los códigos `200`, `400`, `401` y `403` en OpenAPI.
- Declarar el permiso específico con `@RequierePermiso` y aplicar el guard vigente. No comprobar el nombre del rol, recargar el actor ni ampliar `alumno:consultar`, que la HU 22 ya consume. Agregar el permiso a la carga inicial de identidad y conservar la reconciliación aditiva del seed.

## Risks / Trade-offs

- Una unión afectada por la baja lógica de Usuario podría ocultar a un Alumno dado de baja; una unión interna con Profesor excluiría perfiles sin asignación. Verificar ambos casos con PostgreSQL real y comprobar que las uniones no alteran el conteo.
- La nómina expone datos personales. Verificar que no se seleccionen credenciales y que las sesiones sin permiso no reciban la proyección. No modificar la configuración global de autorización.

## Migration Plan

No hay migración de esquema. En instalaciones existentes, ejecutar la carga de identidad solo con autorización del entorno y verificar que exista la clave y la asignación a Administrador antes de ofrecer el endpoint. Para revertir, retirar el endpoint y su referencia en código; no borrar automáticamente el permiso ni las asignaciones persistidas. Cualquier limpieza de datos requiere autorización independiente.

## Verification

Probar con Vitest y PostgreSQL 18 mediante Testcontainers los filtros combinados, la proyección de bajas y el conteo paginado. En HTTP, cubrir el contrato y el permiso efectivo con la aplicación inicializada, y preservar la HU 22. Comprobar la carga inicial y su idempotencia en una base aislada, sin duplicar cobertura entre capas. No se generan casos oficiales del plan de pruebas.
