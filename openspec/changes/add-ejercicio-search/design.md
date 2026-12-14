# Design

## Context

Ejercicio, CategoriaEjercicio, Material y Unidad ya están modelados. Ejercicios todavía carece de una operación de consulta y de un módulo NestJS propio. La consulta cruza esas referencias y combina filtros dinámicos con paginación.

## Goals / Non-Goals

Entregar una única operación de lectura en Ejercicios y reutilizar los componentes comunes. El contrato se define en la especificación. La consulta trabaja sobre ejercicios ya registrados.

## Decisions

### 1. Frontera del DTO y construcción de criterios

La ubicación del objeto de criterios la define el contrato que lo utiliza. Si los criterios son propios del caso de uso, se declaran en aplicación. Si forman parte de la firma de un repositorio de dominio, como en esta consulta, se declaran junto a su interfaz. La factory vive en presentación porque conoce el DTO HTTP y lo traduce al contrato interno. Así el repositorio puede definir su entrada sin importar tipos de aplicación o presentación.

- En presentación, `EjerciciosController.listEjercicios(dto)` recibe `ListEjerciciosDto`, que extiende `PaginationDto` y agrega `nombre?` y `categoriaId?`. El controller llama a `ListEjerciciosQueryFactory.fromDto(dto)` y pasa el Query Object resultante a `ListEjerciciosUseCase.execute(query)`. La factory pertenece a presentación porque traduce el contrato HTTP a los criterios de aplicación.
- `ListEjerciciosQuery` representa los criterios `{ nombre, categoriaId, page, limit }`. Los valores iniciales de paginación provienen de `PaginationDto`. Los criterios, el contrato `IEjerciciosRepository` y su resultado `EjerciciosPaginados` viven en archivos separados de `domain/interfaces/`. El repositorio devuelve agregados y su contrato se ubica en dominio por indicación del usuario, como los repositorios de identidad. AGENTS.md §5.2 ubica los puertos de lectura que devuelven proyecciones junto a la operación de aplicación.
- El caso de uso proyecta las filas a `EjercicioListadoResult`, definido en `application/results/ejercicio-listado.result.ts`, y usa `toPage` para componer la respuesta a partir del total filtrado y los parámetros solicitados. La clase de respuesta para Swagger vive en `presentation/swagger/ejercicio-listado.response.ts`. La proyección devuelve los nombres de `categoria`, `material` y `unidad` como texto, con `material: null` cuando no hay material.
- Para esta lectura se aplica el flujo indicado por el usuario. Es una excepción puntual a AGENTS.md §5.6, que prescribe entregar el DTO directamente al caso de uso. Aquí el Query Object es el objeto de criterios que construye la factory y la operación ejecutable es el caso de uso.
- `Ejercicio` conserva su modelo. Esta lectura de catálogo no incorpora invariantes ni cálculos de negocio que justifiquen un método de entidad.

### 2. Adaptador y proyección

`MikroOrmEjerciciosRepository` vive en `infrastructure/repositories/`. Recupera las referencias en bloque, con unión izquierda para material, filtra la baja lógica de Ejercicio y combina categoría exacta con `PartialMatchQueryHelper.buildPartialMatchCondition` sobre la columna `nombre`. El helper implementa la coincidencia por contenido sin distinguir mayúsculas ni tildes. Después de ordenar, aplica `PaginationQueryHelper.applyPagination` y ejecuta `getResultAndCount()` en un paso separado. Devuelve las filas y el total filtrado.

Por indicación del usuario, esta consulta compone `Page<T>` en el caso de uso. Es una excepción puntual a AGENTS.md §5.11, que ubica `toPage` en la implementación del puerto. Se usan los mismos componentes comunes de paginación.

La aclaración general de las historias de usuario establece que el frontend dispara la búsqueda por nombre al presionar Enter. La API ejecuta la búsqueda al recibir la solicitud. El comportamiento del teclado se verifica en el caso manual de sistema.

La consulta de base conserva el conteo filtrado y evita cargar una relación por ejercicio. Filtrar en memoria alteraría el significado de la página y obligaría a traer más filas.

### 3. Autorización y foto

- Reutilizar el permiso `ejercicio:consultar` del catálogo inicial. El guard decide por permiso efectivo. Se habilita el acceso a cada rol mediante la operación de asignación de permisos, preservando sus asignaciones previas.
- `ListEjerciciosUseCase` usa el servicio de almacenamiento mediante `IObjectStorage.getReadUrl` para resolver las claves presentes en la página. El DTO devuelve el enlace temporal en `foto` o `null` si el ejercicio carece de foto. El módulo y su configuración se reutilizan según el contrato de almacenamiento vigente.
- Incorporar `EjerciciosModule` a `CatalogoModule`, que actúa como agrupador, y registrar el catálogo en la aplicación.

## Risks / Trade-offs

- Una unión interna con Material ocultaría ejercicios sin material. La integración cubre ese caso.
- La falta de configuración S3 impide el arranque al importar el módulo existente. Registrar los requisitos de configuración para los entornos que ejecuten la API y usar un doble del puerto para verificar el catálogo sin acceder al bucket real.
- La búsqueda parcial puede requerir otra estrategia de indexación si el catálogo crece. Para este alcance se reutiliza la extensión y el helper ya disponibles.

## Testing

La integración HTTP usa PostgreSQL 18 y S3Mock efímeros. El arnés de S3Mock en `test/support/` fija la imagen, crea un bucket aislado y entrega la configuración para el adaptador S3 de producción. El escenario con foto sube una imagen de prueba y descarga el archivo desde la URL devuelta por el listado. S3Mock permite verificar los bytes servidos. La generación de la firma se cubre con la prueba existente del adaptador y los casos de aplicación usan dobles del repositorio y del almacenamiento.

## Migration Plan

El esquema actual cubre la consulta. La puesta en servicio requiere asignar el permiso existente a los roles que consulten el catálogo y configurar el almacenamiento. Revertir el cambio retira la ruta y su composición. Las asignaciones del entorno se gestionan desde el catálogo de roles.
