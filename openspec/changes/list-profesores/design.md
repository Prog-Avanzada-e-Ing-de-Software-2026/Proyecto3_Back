# Design

## Context

`ListEntrenamientosQueryFactory` transforma los nombres del DTO y entrega un objeto de criterios a `ListEntrenamientosUseCase`, que usa el repositorio de Entrenamiento. La nómina sigue ese flujo y sustituye la búsqueda provisional que está en la rama de HU 19.

## Decisions

- Usar `ListProfesoresDto` sobre `PaginationDto`. El controller llama a `ListProfesoresQueryFactory.fromDto` y pasa el objeto `ListProfesoresQuery` al caso de uso. La factory convierte `estado=activo` en `activo: true`, `estado=baja` en `activo: false` y omite `activo` cuando no se recibe estado. Así el repositorio trabaja con el filtro de dominio y la API conserva su vocabulario.
- Agregar `listProfesores` al `IProfesorRepository` existente e implementarlo en `MikroOrmProfesorRepository`. Una proyección para la lista recupera el email asociado y agrega el número total de alumnos asignados, incluidos los dados de baja en la misma consulta, sin cargar las colecciones. El total de filas cuenta Profesores, con independencia de la cantidad de alumnos.
- Usar los helpers de búsqueda parcial y paginación y ordenar por nombre e identificador. El caso de uso aplica el mapper al resultado de consulta y arma el sobre `Page`. Una búsqueda sin coincidencias devuelve una página vacía para que el consumidor muestre el aviso.
- Incluir bajas en esta consulta de nómina, también al obtener el email del Usuario. Mantener los filtros habituales en el resto de las lecturas. Aplicar la autorización en el controller mediante `@RequierePermiso(PROFESOR_CONSULTAR)`.

## Risks / Trade-offs

- La unión con alumnos puede multiplicar las filas antes de paginar. La consulta agrega el recuento por Profesor y pagina la proyección con una fila por perfil.
- El conteo representa alumnos activos actualmente asignados. Una baja de Profesor que desasigna a sus alumnos se refleja con un conteo de cero.

## Migration Plan

Se usan las entidades `Profesor`, `Usuario` y `Alumno` y el permiso ya existente. La reversión del cambio retira el endpoint sin migraciones de datos.

## Verification

Verificar el contrato HTTP de filtros, paginación y permisos, y el recuento y la inclusión de bajas en PostgreSQL. Se difiere la escritura y ejecución de pruebas según lo solicitado.
