# Design

## Context

La nómina administrativa (HU 25) proyecta datos de `Alumno`, `Usuario` y `Profesor`. El commit `1e9b52e` reemplazó el caso de uso por un Query Object ejecutable. En el `develop` local (`11ec5bf`), Profesores y Entrenamientos usan el patrón de criterios tipados: una factory de presentación adapta el DTO y el caso de uso recibe los criterios, invoca al puerto y compone la página. Esos recorridos no difieren en la rama actual. Profesores es el precedente principal por tratarse de otra nómina.

## Decisions

- **H1 — Criterios tipados, no un ejecutor.** Restaurar `ListAlumnosNominaUseCase` como única operación de aplicación registrada. `ListAlumnosNominaQueryFactory.fromDto` vive en `presentation/factories/` y traduce el DTO validado a `ListAlumnosNominaQuery`, un tipo de datos de aplicación. Traslada nombre y paginación sin duplicar el helper de búsqueda; convierte los literales a booleanos sin confundir `false` con la ausencia. El controller entrega los criterios al caso de uso; este no importa el DTO ni vuelve a interpretar filtros. Ni la factory ni los criterios son providers.
- **H2 — SQL en infraestructura, página en aplicación.** Mantener `MikroOrmAlumnoNominaReader` en `infrastructure/queries/`. Devuelve `{ items, total }`: selecciona las mismas columnas y aliases, conserva el formato de fecha `YYYY-MM-DD`, aplica los filtros, ordena por nombre e ID y pagina en PostgreSQL. El total cuenta todas las coincidencias sin límite ni desplazamiento. El caso de uso mapea con `toAlumnoNomina` y llama a `toPage`; `Page<T>` no expone `total`. No cambiar los helpers comunes ni los consumidores anteriores, incluida la HU 22.
- **H3 — El lector especializado se justifica por la proyección, no por el Query Object.** Mantener `IAlumnoNominaReader` y su token en un archivo de interfaz separado junto al caso de uso, y `AlumnoNominaData` en `application/results/`, con la unión discriminada para Profesor. No devolver esta proyección desde `IAlumnoRepository`: un repositorio de agregado no debe importar un tipo propio de aplicación. No introducir un segundo puerto ni un adaptador que solo delegue.
- **Contrato vigente.** Mantener ruta, DTO, OpenAPI y autorización con `alumno:consultar-nomina` (RN-34). Conservar el email del Usuario dado de baja, la unión izquierda con Profesor y los filtros por `Alumno.activo` y por nulidad de la relación. No alterar entidades, esquema, dependencias, permisos, seed ni otros módulos.

## Risks / Trade-offs

- Un filtro omitido convertido a `false` alteraría el listado. Verificar la factory aparte de la composición del caso de uso.
- Una unión distinta podría ocultar bajas o alumnos sin Profesor; un conteo limitado produciría un total de páginas incorrecto. Conservar la consulta y verificar el contrato con PostgreSQL real, incluidos filtros combinados y una página fuera del rango con coincidencias.
- El lector agrega un contrato específico respecto del precedente de Profesores, pero evita invertir la dependencia entre dominio y aplicación. No adoptar este lector como requisito para otros listados.

## Migration Plan

No hay migración ni cambios de despliegue. Deshacer la sustitución del caso de uso introducida por `1e9b52e` sin reescribir historial ni tocar los commits anteriores de HU 25. Preservar las partes equivalentes de ese commit: lector, proyección en aplicación y comprobaciones PostgreSQL de conteo. Si se autoriza un commit de reversión separado, verificará que su alcance sea solo `1e9b52e` y la reimplementación recuperará esas pruebas. Sin autorización de commits, los cambios quedan locales para revisión. No publicar ni archivar.

## Verification

- **Factory:** traslado de nombre, página y límite; traducción de ambos valores de cada filtro; ausencia y defaults del DTO preservados.
- **Caso de uso:** comprobar con un doble del lector que consume los criterios tipados sin reinterpretarlos, que mapea Profesor presente o ausente y que `totalPages` se obtiene del conteo, incluso con la página vacía.
- **PostgreSQL real:** conservar las suites existentes, incluido el bloque de `1e9b52e` que comprueba la segunda y tercera página con filtros combinados y límite cinco. Verificar contrato HTTP, RN-34, bajas, HU 22 y carga inicial de permisos; no editar casos oficiales.
