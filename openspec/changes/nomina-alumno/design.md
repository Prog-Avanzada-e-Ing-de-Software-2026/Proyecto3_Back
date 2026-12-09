# Design

## Context

La nómina administrativa (HU 25) y la consulta de alumnos asignados (HU 22) comparten entidad, pero no alcance, permiso ni respuesta. La HU 25 usa datos existentes de `Alumno`, `Usuario` y `Profesor`, sin cambiar su modelo.

## Decisions

- **H1 — Una operación de aplicación.** `ListAlumnosNominaQuery.execute(dto)` reemplaza al caso de uso anterior; el controller conserva la ruta, el DTO y OpenAPI. El DTO sigue validando los literales; la consulta distingue `true`, `false` y ausencia, reúne los criterios y compone el resultado. Se descarta encadenar un caso de uso y un Query Object porque no delimitarían responsabilidades distintas.
- **H2 — SQL en infraestructura, respuesta en aplicación.** `MikroOrmAlumnoNominaReader` vive en `infrastructure/queries/` y devuelve solo `{ items, total }`. Reutiliza la selección de columnas, los aliases, `to_char` para la fecha, el orden nombre/ID y los helpers de coincidencia parcial y paginación SQL. Conserva el conteo de todas las coincidencias, sin límite ni desplazamiento. Aplicación usa `toAlumnoNomina` para armar `profesorAsignado` y `toPage` para calcular `totalPages`; el total de filas no se expone. No se modifica el contrato de `Page<T>` ni sus helpers.
- **H3 — Contrato de lectura en aplicación.** `IAlumnoNominaReader` y los criterios viven junto al Query Object; `AlumnoNominaData` conserva la unión discriminada para los datos planos de Profesor y pasa a `application/results/`. `AlumnosModule` vincula el lector mediante un token interno. Se retira `listAlumnosNomina` de `IAlumnoRepository` y se reemplaza la excepción anterior: la proyección cruza tres agregados y no pertenece al puerto de un solo agregado. Los demás métodos y los exports del módulo no cambian.
- Proyectar el email del Usuario incluso si está dado de baja, y usar una unión izquierda con Profesor para no perder alumnos sin asignación. Filtrar por `Alumno.activo` y por nulidad de la relación, no por el estado de Usuario o de Profesor. Limitar cualquier excepción a la baja lógica a esta lectura.
- Declarar el permiso específico con `@RequierePermiso` y aplicar el guard vigente. No comprobar el nombre del rol, recargar el actor ni ampliar `alumno:consultar`, que la HU 22 ya consume. Agregar el permiso a la carga inicial de identidad y conservar la reconciliación aditiva del seed.

### Discrepancia de paginación

`AGENTS.md` §5.11 asigna la composición de `Page<T>` al puerto en un punto y a aplicación en «Ejecución y proyección». Para HU 25 se propone seguir este segundo criterio, que coincide con `docs/agreements/arquitectura.md` §6. La aclaración de la guía, los comentarios de los helpers y la migración de otros consumidores (incluido `listarAsignados`, HU 22) quedan fuera del refactor.

## Risks / Trade-offs

- Una unión afectada por la baja lógica de Usuario podría ocultar a un Alumno dado de baja; una unión interna con Profesor excluiría perfiles sin asignación. Verificar ambos casos con PostgreSQL real y comprobar que las uniones no alteran el conteo.
- La nómina expone datos personales. Verificar que no se seleccionen credenciales y que las sesiones sin permiso no reciban la proyección. No modificar la configuración global de autorización.

## Migration Plan

No hay migración de esquema. En instalaciones existentes, ejecutar la carga de identidad solo con autorización del entorno y verificar que exista la clave y la asignación a Administrador antes de ofrecer el endpoint. Para revertir, retirar el endpoint y su referencia en código; no borrar automáticamente el permiso ni las asignaciones persistidas. Cualquier limpieza de datos requiere autorización independiente.

Revertir solo este refactor implica restaurar el adaptador y el contrato internos previos; no retirar el endpoint ni modificar datos, permisos o esquema.

## Verification

Probar el Query Object con Vitest y un doble de su puerto: criterios booleanos y ausentes, traslado de nombre y paginación, filas con y sin Profesor y composición del resultado a partir del total filtrado. Reutilizar las suites existentes con PostgreSQL 18 y Testcontainers para verificar bajas, contrato HTTP, permiso efectivo (RN-34), regresión de HU 22 y carga inicial. Completar en los casos técnicos existentes la evidencia de conteo con todos los filtros combinados y de una página fuera del rango con coincidencias. No agregar casos oficiales de HU 25 ni duplicar la cobertura vigente.
