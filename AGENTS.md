# AGENTS.md — proyecto3_back

Guía operativa para agentes de IA en este repositorio. La documentación y los artefactos de OpenSpec se escriben en español; los identificadores técnicos y los mensajes de commit se escriben en inglés. En el código, el verbo va en inglés y el concepto de dominio conserva el español del lenguaje ubicuo (§4).

## 1. Contexto del proyecto

Backend de una aplicación de gestión de gimnasio: los profesores arman planes de entrenamiento y los alumnos registran sus entrenamientos. Está construido con NestJS 12, TypeScript estricto (ESM), MikroORM 7 y PostgreSQL, y se prueba con Vitest 4, oxlint y Prettier sobre Yarn 4.18.1 y Node 24. La documentación de dominio vive en `docs/dominio/` y es normativa: `Reglas de negocio.md` (reglas vigentes con identificadores estables) y `User Stories.md` (26 historias vigentes: `HU 1`, `HU 3`..`HU 25`, `HU 30` y `HU 31`) son la fuente de verdad vigente y se mantienen sincronizadas con el alcance del MVP. Todo cambio que altere comportamiento debe reflejarse además en un cambio de OpenSpec. Mantener el **lenguaje ubicuo** del dominio: no traducir ni renombrar sus términos en el código sin justificación.

La arquitectura —estructura de carpetas, capas, límites entre módulos, modelado, convenciones de persistencia y qué probar por capa— está definida en `docs/agreements/arquitectura.md`. Ese documento es de **cumplimiento obligatorio**: se lee y se sigue antes de proponer o implementar un cambio que toque esas materias, y no se aparta de él por conveniencia ni por analogía con otros proyectos. Ante discrepancia con este archivo manda `AGENTS.md`, y la discrepancia se reporta para corregir la guía; nunca se elige en silencio la versión más cómoda.

Las buenas prácticas de desarrollo —principios de trabajo, contratos HTTP y validación, Swagger/OpenAPI, persistencia e integridad, logging y trazabilidad, pruebas, el modelo de ramas GitFlow y contenido mínimo de PR— se documentan en `docs/agreements/buenas_practicas.md`. Es un documento de **orientación vigente**, no una norma: no sustituye a este archivo, a `docs/agreements/arquitectura.md`, a la especificación OpenSpec aprobada, a los contratos ni al código vigente, y no habilita por sí solo cambios, commits, push, PR, merges ni despliegues. Se consulta como complemento cuando este archivo o la arquitectura remiten a él. Jerarquía ante discrepancia: `AGENTS.md` → `docs/agreements/arquitectura.md` → `docs/agreements/buenas_practicas.md`; la discrepancia se reporta para corregir la guía y nunca se resuelve en silencio.

Ese documento ya está alineado con GitFlow, adoptado según §10, y su §4 describe Swagger/OpenAPI, cuya dependencia ya está instalada. `@nestjs/swagger` está en `package.json`: el registro del `SwaggerModule` en `src/main.ts`, la ruta de documentación y la decoración de los controllers se entregan en el cambio de OpenSpec que exponga el primer endpoint, y cada endpoint posterior se documenta en el mismo cambio que lo crea.

La **estrategia de testing** del repositorio está en `docs/agreements/testing.md`: qué se prueba en cada capa, el nivel mínimo que comprueba el comportamiento sin duplicar cobertura, la prioridad de esfuerzo `dominio → endpoints → casos de uso → persistencia`, Vitest con MikroORM y PostgreSQL real vía Testcontainers, el aislamiento del entorno, la cobertura esperada por módulo y la trazabilidad de cada caso a una regla o criterio de aceptación. Es de **cumplimiento obligatorio** al escribir o modificar pruebas: no se adopta otra estrategia por conveniencia ni por analogía con otros proyectos. §7 conserva los comandos y las reglas operativas del día a día; ante discrepancia manda `AGENTS.md` y la discrepancia se reporta. En materia de pruebas la precedencia es `AGENTS.md` → `docs/agreements/testing.md` → `docs/agreements/buenas_practicas.md`.

## 2. Comandos

| Objetivo | Comando |
| --- | --- |
| Instalar dependencias | `yarn install` |
| Desarrollo con watch | `yarn start:dev` |
| Build | `yarn build` |
| Typecheck | `yarn typecheck` |
| Lint | `yarn lint` |
| Verificar referencias entre documentos | `yarn check:docs` |
| Formatear | `yarn format` |
| Tests unitarios | `yarn test` |
| Tests e2e | `yarn test:e2e` |
| Cobertura | `yarn test:cov` |
| Crear migración | `yarn db:migration:create` |
| Aplicar migraciones | `yarn db:migration:up` |
| Revertir migración | `yarn db:migration:down` |
| Migraciones pendientes | `yarn db:migration:pending` |
| Verificar esquema | `yarn db:migration:check` |
| Ejecutar un seed | `yarn db:seed <nombre>` |

## 3. Flujo SDD obligatorio (OpenSpec)

**Regla principal: no se escribe código de producción sin un cambio de OpenSpec aprobado.** Un cambio es la unidad de trabajo; no hay implementación "directa" de funcionalidades.

### 3.1 Fases y gates

| # | Fase | Comandos | Gate para avanzar |
| --- | --- | --- | --- |
| 0 | Explorar (solo lectura) | `openspec context --json`, `openspec list --specs`, `openspec show <capability> --type spec` | Requisitos existentes y decisiones abiertas identificados |
| 1 | Proponer | `openspec new change <kebab-case>` | Cambio creado por el CLI, nunca a mano |
| 2 | Artefactos | `openspec status --change <name> --json`, `openspec instructions <artifact> --change <name> --json` | `proposal.md`, `specs/**/spec.md`, `design.md` (cuando aplique) y `tasks.md` completos |
| 3 | Validar planificación | `openspec validate <name> --strict` | Sale con código 0 |
| 4 | Aprobación humana | — | El usuario pide explícitamente implementar |
| 5 | Implementar | `/opsx-apply <name>` o skill `openspec-apply-change` | Rama `feature/<change-name>` creada desde `develop` (§10); todas las tareas `[x]` y suites en verde |
| 6 | Verificar | `openspec validate <name> --strict` + suites | Cada escenario demostrado con evidencia |
| 7 | Archivar | `openspec archive <name>` | Tareas completas, validación en verde y aprobación del usuario |

### 3.2 Reglas del flujo

1. **Explorar antes de proponer.** Leer los specs existentes y los documentos de dominio. No proponer algo que ya existe o que contradice una regla de negocio.
2. **Un cambio = un comportamiento coherente.** Nombre en kebab-case (`add-plan-builder`, `register-training`). Nunca crear directorios dentro de `openspec/changes/` a mano: usar siempre `openspec new change`.
3. **Orden de artefactos:** `proposal` → `specs` → `design` → `tasks`. Respetar las dependencias que devuelve `openspec status`.
4. **`specs` es obligatorio.** Es un delta (`ADDED`, `MODIFIED`, `REMOVED`) con requisitos en `SHALL`/`MUST` y al menos un escenario `Given/When/Then` por requisito. Solo comportamiento observable; nada de detalles de implementación.
5. **`design.md`** se crea siempre que el cambio toque más de un módulo, altere el modelo de datos o migraciones, agregue dependencias, o implique decisiones de seguridad o rendimiento (la mayoría de los cambios de este proyecto). Debe registrar: decisión, alternativas descartadas, módulos/entidades/migraciones afectadas, riesgos y estrategia de pruebas. Solo puede omitirse en un cambio trivial sin esas condiciones, y la justificación se registra en `proposal.md`.
6. **`tasks.md` es el contrato de ejecución.** Una tarea por unidad verificable, ordenada por dependencia, con su prueba asociada y trazabilidad al requisito que la origina.
7. **La planificación y la implementación nunca ocurren en el mismo turno.** Terminar la propuesta, presentarla y esperar un pedido explícito de implementación.
8. **Validar antes de implementar y antes de archivar:** `openspec validate <name> --strict`.
9. **No ampliar alcance en silencio.** Si durante la implementación aparece comportamiento no especificado, detenerse y actualizar los artefactos (skill `openspec-update-change`) antes de escribir código.
10. **Archivar sincroniza los specs principales.** `openspec archive` mueve el cambio a `openspec/changes/archive/` y aplica el delta sobre `openspec/specs/`. No editar `openspec/specs/` a mano para reflejar un cambio: usar `openspec-sync-specs` o archivar.
11. **Artefactos en español**, con los encabezados estructurales y las palabras clave `SHALL`/`MUST` en inglés, según `openspec/config.yaml`.
12. **Trazabilidad:** cada requisito referencia las reglas o historias de la documentación de dominio cuando existan; cada commit referencia el cambio con `Refs: openspec/changes/<name>`.

### 3.3 Capacidades (capability paths)

Usar nombres en kebab-case, descriptivos y alineados al dominio. Mantener el path existente de una capacidad ya especificada y no crear una capacidad nueva si el comportamiento pertenece a una que ya existe.

### 3.4 Excepción documental

Solo los cambios sin efecto en comportamiento, contratos, esquema o código pueden hacerse sin un cambio de OpenSpec. Quedan comprendidos: typos y aclaraciones en `docs/dominio/`, y la documentación de convenciones (`AGENTS.md` y `docs/agreements/`), que no altera comportamiento por sí misma. La excepción debe declararse explícitamente en la respuesta. Ante la duda, crear el cambio.

## 4. Convenciones de código

- **Idioma de los identificadores:** el **verbo va en inglés** y el **concepto de dominio va en español**, con la grafía exacta del lenguaje ubicuo de `docs/dominio/Analisis de dominio.md`. El código no traduce ni renombra términos del dominio (§5.1).
  - Verbos técnicos y de intención en inglés: `createEntrenamiento()`, `findPlanById()`, `listAlumnos()`, `CreatePlanUseCase`, `FindPlanByIdQuery`, `CreatePlanDto`.
  - Entidades, value objects, atributos, enums y conceptos en español, sin traducir: `Plan`, `Entrenamiento`, `Alumno`, `Profesor`, `fechaDesde`, `cantidadObjetivo`, `prescripcionesSemanales`.
  - Comportamientos del dominio en español, tal como figuran en el lenguaje ubicuo: `estaActivo()`, `abarcaRangoDeFechas()`, `darDeBaja()`, `puedeSerConsultadoPor()`. Un método de entidad nombra un comportamiento del negocio, no una operación de CRUD.
  - Identificadores transversales técnicos en inglés: `createdAt`, `updatedById`, `deletedAt` (§6.1), `execute`, `input`, `result`, y los componentes comunes de paginación (§5.11): `Page`, `PaginationDto`, `toPage`, `mapPage`, `PaginationQueryHelper.applyPagination`, con `page`, `limit`, `total` y `offset` como parámetros.
  - Archivos y carpetas: verbo en inglés y sustantivo de dominio en español, con el guion de §5.2: `create-plan.use-case.ts`, `plan.entity.ts`, `plan.repository.interface.ts`, `micro-orm-plan.repository.ts`. Un sustantivo transversal técnico, que no pertenece al dominio, queda en inglés: `pagination.dto.ts`, `pagination.mapper.ts`, `page.interface.ts`.
  - **La frontera entre las dos reglas es la naturaleza del nombre:** si describe una regla del gimnasio, queda en español aunque sea un método; si describe una operación técnica sobre los datos, va en inglés. `createEntrenamiento()` crea una fila; `darDeAlta()` cambia el estado de negocio de un `Alumno`.
  - Renombrar un concepto de dominio es una decisión de alcance: se cambia primero en `docs/dominio/` mediante un cambio de OpenSpec, nunca solo en el código.
- **ESM:** `package.json` tiene `"type": "module"` y `tsconfig` usa `nodenext`. Todo import relativo lleva extensión `.js` (`import { AppModule } from './app.module.js'`).
- **TypeScript estricto:** no relajar `strict` ni usar `@ts-ignore` sin justificación escrita.
- **NestJS:** un módulo por capacidad de negocio. La estructura de carpetas, las capas y las dependencias permitidas están en §5; no se repiten acá.
- **Validación de entrada:** DTO como clase con `class-validator` y `ValidationPipe` global. Detalle en §5.6.
- **MikroORM:** el ORM no se inyecta en `application/` ni en `domain/`: los casos de uso (comandos y lecturas) acceden a la persistencia a través de un contrato (§5.4).
  - Las entidades y agregados se llaman `*.entity.ts` y viven en `domain/entities/`; los value objects persistidos como tabla propia de su agregado se llaman `*.vo.ts`, viven en `domain/value-objects/` y el config descubre ambos (`./src/**/*.entity.ts` y `./src/**/*.vo.ts`).
  - Usar los decoradores legacy de `@mikro-orm/decorators/legacy`, consistentes con el `ReflectMetadataProvider` configurado.
  - Las migraciones viven en `src/migrations`.
  - Toda entidad persistente declara las seis columnas de auditoría de §6.1 en su propia definición; el flujo de aplicación que la crea o la modifica las completa, nunca la entidad.
- **Reglas de dominio:** se validan dentro de la raíz del agregado, no en controladores ni en DTOs. Un VO es inmutable; una entidad conserva identidad.
- **Errores de dominio:** no exponer detalles de persistencia en la API. Los errores semánticos se traducen a HTTP en el límite de presentación, sin filtrar trazas ni detalles internos.
- **Manejo de errores:** el tratamiento general está centralizado en un filtro global; `try/catch` es selectivo y solo traduce excepciones técnicas, recupera de un fallo esperable con alternativa concreta, agrega contexto sin ocultar la causa o compensa una operación no atómica. Un `catch` que solo registra y devuelve vacío está prohibido. Las excepciones del driver se traducen en `infrastructure/`; nunca llegan al cliente.
- **Comentarios:** documentan solo la razón de una decisión, una excepción deliberada o una regla que el código no deja ver. No citan identificadores de reglas (`RN-nn`) ni de historias (`HU n`) salvo pedido explícito: esa trazabilidad pertenece al nombre del test (§10).
- **Formato:** Prettier (`singleQuote`, `trailingComma: all`) y oxlint. No introducir reglas nuevas de lint sin justificarlo.
- **Guardas de arquitectura en oxlint:** `.oxlintrc.json` hace cumplir automáticamente cuatro reglas, verificadas contra `yarn lint`:
  - `import/no-cycle` detecta ciclos entre módulos, síntoma de límites mal trazados (§5.4).
  - `no-restricted-imports` prohíbe `@nestjs/cqrs` y sus subrutas, que §5.8 descarta.
  - En `src/modules/*/domain/**`, `no-restricted-imports` prohíbe las excepciones de `@nestjs/common` (`HttpException` y derivadas): el dominio no conoce HTTP (§5.4).
  - `typescript/no-explicit-any` cierra el `any` implícito de facto, coherente con «no relajar `strict`».

  El campo `plugins` de oxlint **reemplaza** el conjunto base, por eso el archivo lista explícitamente `unicorn`, `oxc`, `typescript` e `import`. Lo que ninguna regla cubre —nombre de archivo `<capacidad>.service.ts`, un caso de uso por intención, procedencia del actor de auditoría— sigue siendo responsabilidad de revisión y pruebas, no del linter.

## 5. Arquitectura y límites de módulos

Fundamento y justificación de esta sección: `docs/agreements/arquitectura.md`, de cumplimiento obligatorio según §1. Ante discrepancia, manda `AGENTS.md`.

### 5.1 Identidad arquitectónica y regla de simplicidad

- **Estilo:** monolito modular. Una aplicación, un despliegue, módulos NestJS cohesionados por capacidad de negocio.
- **Partición:** por capacidad primero y capa después; nunca por carpetas globales de `controllers`, `services` y `repositories`.
- **Capas internas:** presentación, aplicación, dominio e infraestructura.
- **Modelado:** DDD pragmático — lenguaje ubicuo, raíces de agregado, entidades, value objects e invariantes. El lenguaje ubicuo está en `docs/dominio/Analisis de dominio.md` y no se traduce ni renombra.
- **Un solo bounded context:** «Entrenamiento». Dividir el código en módulos NestJS **no** crea contextos adicionales. No proponer microservicios, event bus, CQRS formal ni event sourcing sin requisitos documentados y aprobados.
- **Puertos de persistencia:** obligatorios en el borde de aplicación. Los casos de uso —comandos y lecturas— acceden a los datos a través de una interfaz y nunca de `EntityRepository`, `EntityManager` ni `QueryBuilder`. La interfaz no se crea por operación: se reutiliza el contrato existente que ya cubre la lectura o la escritura necesaria. La implementación concreta vive en `infrastructure/` y se vincula mediante inyección de dependencias de NestJS.
- **Resto de abstracciones:** selectivas. Fuera de ese borde, una interfaz, un adapter, un servicio de dominio o una Factory se justifican por desacoplamiento real, testabilidad, varios consumidores o una regla compleja; nunca por plantilla. No se exige una Factory por entidad.

**Regla rectora:** aplicar el patrón más simple que proteja la regla y permita probarla. Un caso de uso fino no es ceremonia: es el nombre de la intención, el límite transaccional y el test asociado. El **único borde obligatorio es el puerto de persistencia**; lo que sigue siendo antipatrón es encadenar capas **por encima** de él —interfaces que envuelven interfaces, repositorios que solo reenvían a otros repositorios— y los handlers sin necesidad concreta.

### 5.2 Estructura de carpetas

```text
src/
├── main.ts
├── app.module.ts
├── mikro-orm.config.ts
├── migrations/
├── seeder/                  # Entrypoints de seeds; la lógica vive en cada módulo
├── common/                  # Solo lo transversal real, usado por dos o más módulos
│   ├── application/         # Colaboradores de aplicación transversales (paginación)
│   ├── domain/              # Errores comunes
│   ├── infrastructure/      # Adaptadores transversales (query builder de paginación)
│   └── presentation/        # Filtro HTTP global, decorador de actor, DTO comunes
└── modules/
    └── <capacidad>/         # alumnos, profesores, planes, entrenamientos, seguimiento, auth
        ├── <capacidad>.module.ts
        ├── presentation/
        │   ├── <capacidad>.controller.ts
        │   ├── dto/
        │   └── factories/         # Traducción de DTO a criterios internos, si hace falta
        ├── application/
        │   ├── use-cases/          # Casos de uso: comandos y lecturas
        │   │   ├── <verbo>-<sustantivo>.use-case.ts
        │   │   ├── <nombre>.query.interface.ts     # Criterios de un puerto especializado, si hacen falta
        │   │   └── <nombre>-reader.interface.ts   # Puerto de proyección (I<Nombre>Reader), si hace falta
        │   ├── results/            # Resultados propios de aplicación (<Nombre>Result)
        │   ├── services/           # Colaboradores compartidos por dos o más casos de uso
        │   └── mappers/            # Agregado → proyección de las lecturas
        ├── domain/
        │   ├── entities/
        │   ├── value-objects/
        │   ├── factories/          # Solo cuando la construcción de la entidad lo justifique
        │   ├── services/           # Reglas de dominio que no caben en una entidad o abarcan varios agregados
        │   ├── errors/
        │   └── interfaces/         # Repositorio del agregado y tipos propios de su firma
        └── infrastructure/
            ├── repositories/       # MikroOrm<Agregado>Repository
            └── queries/            # Implementación de puertos de lectura (QueryBuilder)
```

- `seeder/` contiene solo entrypoints: levantan el contexto de Nest, resuelven un caso de uso por nombre y lo ejecutan. La carga inicial de datos se implementa como caso de uso del módulo dueño del agregado, nunca dentro de `seeder/`. **Excepción autorizada (`seed-catalogo`):** los seeds iniciales de categorías de ejercicio, materiales, unidades, objetivos de plan y ejercicios, y su compuesto `catalogo`, usan el EntityManager contextual directamente en `seeder/`, sin casos de uso ni puertos de persistencia. Pueden leer Usuario/Rol solo para resolver un administrador activo existente y completar la auditoría. Las fotos usan el puerto de almacenamiento común. No crean actores ficticios, no modifican identidad, no reactivan bajas ni sobrescriben registros existentes; no habilitan acceso ORM directo en la aplicación ni alteran los seeds de identidad.
  - **Excepción autorizada (`seed-personas`):** los seeds ficticios de profesores y alumnos, sus usuarios y el compuesto `personas` pueden persistir directamente con el EntityManager contextual dentro de `seeder/`. Usan los constructores de dominio y el hasher existente, exigen un administrador activo para auditoría y crean cada par Usuario–perfil en una sola transacción. No adoptan cuentas ajenas, sobrescriben datos, reactivan bajas ni modifican los seeds de identidad; la excepción no habilita acceso ORM directo en los flujos normales.
  - **Excepción autorizada (`seed-planes`):** la carga interna de los dos planes ficticios usa el EntityManager contextual en `seeder/`. Resuelve referencias existentes, audita con el Usuario del profesor asignado y guarda el lote en una transacción. No habilita ORM directo fuera del seed ni reemplaza un futuro caso de uso de alta.
  - **Excepción autorizada (`seed-seguimiento`):** el seed de demostración puede usar el EntityManager contextual para cargar en una transacción las identidades, asignaciones, planes y entrenamientos de la matriz SEG. Reutiliza el catálogo, las fábricas de dominio y el administrador activo para la auditoría de identidades.
- `application/services/` reúne los colaboradores que comparten dos o más casos de uso del mismo módulo —por ejemplo, resolver un conjunto de nombres o verificar una regla antes de escribir—. No son servicios de dominio ni repositorios: reciben casos de uso y agregados ya resueltos.
- **Ubicación de tipos y contratos.** Cada tipo vive en la capa que define su significado. Los DTO HTTP viven en `presentation/dto/`. Cuando una operación aprobada traduce el DTO a criterios internos, la factory que conoce el DTO pertenece a presentación. Para la entrada habitual rige §5.6.
- `application/results/` contiene los resultados y proyecciones propios de la operación en `<nombre>.result.ts`, con nombres como `EjercicioListadoResult`. Se ubican ahí aunque los consuma un controller. `application/mappers/` contiene los mappers que construyen esos resultados a partir de los agregados.
- La descripción OpenAPI pertenece a presentación. Una respuesta simple puede documentarse en el controller. Cuando un esquema estructurado o reutilizado merece una clase propia, se documenta en `presentation/swagger/`.
- Crear cada subcarpeta **cuando se implemente** la funcionalidad que la necesita. Nunca carpetas vacías ni archivos ficticios para completar el árbol. **Excepción:** la implementación de persistencia y el contrato que la operación necesita se crean junto con su primer caso de uso, porque el ORM no se accede sin ese borde.
- Los repositorios de agregados viven en `domain/interfaces/<nombre>.repository.interface.ts` y pueden cubrir escrituras y lecturas de esos agregados. Los criterios y resultados que forman parte de su firma se declaran en archivos propios de `domain/interfaces/`. Una lectura especializada que devuelve una proyección propia de la operación declara su puerto en `application/use-cases/<nombre>-reader.interface.ts`. La implementación vive en `infrastructure/`. Se reutiliza un puerto existente si cubre la operación.
- `application/mappers/` proyecta un agregado al resultado de aplicación (`application/results/<nombre>.result.ts`). El mapper no vive dentro del caso de uso ni en el controller.
- Crear cada subcarpeta **cuando se implemente** la funcionalidad que la necesita. Nunca carpetas vacías ni archivos ficticios para completar el árbol. **Excepción:** la implementación de persistencia y el contrato que la operación necesita se crean junto con su primer caso de uso, porque el ORM no se accede sin ese borde.
- **Criterio de ubicación:** cada interfaz vive en la capa que define el contrato que representa.
  - **Presentación** define el formato HTTP: los DTO de entrada viven en `presentation/dto/`. Si traducir el DTO a criterios internos justifica una factory, vive en `presentation/factories/`: adapta la entrada, no decide reglas de negocio.
  - **Aplicación** define lo que entrega el caso de uso: los resultados propios de la operación viven en `application/results/<nombre>.result.ts` y llevan el sufijo `Result`. Un puerto que recupera una proyección específica pertenece a aplicación, junto a la operación que lo consume (`application/use-cases/<nombre>-reader.interface.ts`).
  - **Dominio** define el contrato del repositorio del agregado: su interfaz (`<nombre>.repository.interface.ts`) y los tipos de entrada y salida propios de su firma viven en `domain/interfaces/`, cada uno en su archivo. Una entidad, un VO u otro tipo existente que se use en la firma conserva su ubicación.
  - La implementación de ambos puertos vive en `infrastructure/`. Si un contrato existente cubre la operación, se reutiliza en vez de crear uno nuevo.
- **Un agregado, un puerto.** Cada módulo inyecta el repositorio de los agregados que posee. Cuando el caso de uso necesita un dato de otro agregado, lo pide a un caso de uso de ese agregado (`FindUsuarioByIdUseCase`), nunca a su repositorio: así el dueño del dato conserva sus reglas y su puerto.
- **Límite de baja lógica en el puerto.** Las lecturas habituales excluyen los registros dados de baja; incluir el histórico es un método con nombre explícito (`findByEmailIncluyendoBaja`), no un `filters: false` repartido por la aplicación.
- **`application/` no importa nada de `@mikro-orm/*`.** Si un archivo de `application/` menciona `EntityRepository`, `EntityManager` o `QueryBuilder`, el límite está mal trazado.
- Las entidades de dominio llevan decoradores de MikroORM. Es una **concesión pragmática** decidida, no independencia del ORM: se declara así y no se promete pureza que no existe.
- `*.module.ts` es la composition root: registra controladores y providers, vincula contratos con implementaciones e importa/exporta lo necesario. Un `forwardRef()` recurrente delata límites mal trazados.

### 5.3 Catálogo: submódulos obligatorios

`src/modules/catalogo/` es un módulo agrupador. `ejercicios`, `categorias-ejercicio`, `materiales`, `unidades` y `objetivos-plan` tienen cada uno su subcarpeta con controller, casos de uso, DTO, entidad y módulo NestJS propios. `CatalogoModule` solo los agrupa e importa: no concentra controladores, CRUD ni repositorios.

**Por qué es una excepción y no ceremonia:** `docs/dominio/Analisis de dominio.md` define cada concepto de catálogo como **raíz de su propio agregado** —«cada una de las cuales es raíz de su propio agregado»—, y las historias de catálogo, fuera del alcance del MVP 1.0 pero implementadas y conservadas en el código, los especifican por separado. Un agregado, un submódulo, un cambio de OpenSpec.

El CRUD de catálogo no habilita una ruta distinta: cada comando y cada lectura se implementan como caso de uso, igual que en cualquier otro agregado; un Query Object se agrega solo cuando la lectura lo justifica. Lo que el submódulo propio aporta es aislamiento, no una capa de aplicación más delgada. La implementación de persistencia y el contrato que la operación usa **son obligatorios** en cada submódulo; lo que no se agrega sin motivo son `infrastructure/queries/`, `factories/`, `services/` y `external/`.

### 5.4 Responsabilidades y dependencias por capa

- **`presentation/`** — controllers, DTOs, validación de formato, guards y pipes de entrada. Obtiene el actor autenticado y entrega al caso de uso el DTO o, para una lectura que requiere adaptación, los criterios producidos por una factory de presentación. **No** decide reglas de negocio, no ejecuta consultas ORM y no define transacciones.
- **`application/`** — casos de uso para comandos y lecturas; no existe `<capacidad>.service.ts`. Orquesta, comprueba permisos de operación, recupera agregados, invoca al dominio y coordina la unidad de trabajo **a través de sus puertos**; recibe el DTO de la operación o los criterios tipados de lectura (§5.6 y §5.8). **No** esconde invariantes que pertenecen al agregado, no duplica reglas, no importa nada de `@mikro-orm/*` y **no inyecta el repositorio de otro agregado**: ese dato se obtiene con el caso de uso del agregado dueño.
- **`domain/`** — entidades, raíces de agregado, value objects inmutables, invariantes, servicios y políticas de dominio, factories cuando aportan y contratos de repositorio de sus agregados. **No** importa controllers, DTOs, `Request`, `Response`, `HttpException`, `EntityManager`, `EntityRepository` ni `QueryBuilder` en reglas puras.
- **`infrastructure/`** — implementa los puertos con MikroORM, ejecuta `QueryBuilder`, joins y proyecciones, traduce excepciones técnicas y contiene los adaptadores externos aprobados. Trabaja con agregados, proyecciones y tipos del puerto correspondiente, nunca con DTOs. **No** decide reglas de negocio ni esconde efectos de dominio en consultas o subscribers.

**Dirección permitida:** `presentation → application → domain`, con `infrastructure` implementando los puertos de escritura y de lectura. La única dependencia admitida en sentido contrario es el **DTO de entrada**: `application` lo importa de `presentation/dto/` como contrato de la operación (§5.6), y para eso el DTO no puede importar nada de `application/`, de `domain/` ni del controller. La factory de presentación puede importar el tipo de criterios que adapta; el DTO sigue sin conocer las capas internas. El caso de uso **nunca** ve `EntityRepository`, `EntityManager` ni `QueryBuilder`: recibe su puerto por constructor y lo vincula `*.module.ts`. Prohibido: `domain → presentation`, `domain → infrastructure`, que `application` importe `@mikro-orm/*` y que un módulo importe archivos internos de otro; la integración se realiza mediante proveedores exportados por sus respectivos módulos.

### 5.5 Ruta obligatoria por tipo de operación

| Operación | Implementación |
| --- | --- |
| Comando (crea, modifica, elimina o cambia estado) | `Controller → DTO → UseCase → dominio → I<Agregado>Repository → MikroOrm<Agregado>Repository` |
| Consulta simple (una entidad o agregado, filtros fijos) | `Controller → UseCase → puerto de persistencia (existente o propio) → lector MikroORM → proyección → DTO` |
| Consulta compleja (varias entidades, filtros dinámicos, búsqueda, ordenamiento, paginación, agregaciones) | `Controller → UseCase → puerto de persistencia`; el controller puede adaptar el DTO a criterios con una factory; si las operaciones del ORM no alcanzan, la implementación usa `QueryBuilder`, joins y proyección en `infrastructure/queries/` |
| Construcción de una entidad con datos de varias fuentes o con una invariante de armado | Factory en `domain/factories/` cuando la construcción lo justifica; si no, el constructor o un método estático de la raíz |
| Regla interna de un agregado (invariante, cálculo, transición de estado) | dentro de la entidad o de la raíz del agregado que la posee |
| Regla de negocio que involucra varios agregados, o que una entidad no puede resolver con su información | servicio de dominio en `domain/services/`, invocado por el `UseCase` |
| Coordinación de operaciones y límite transaccional | la decide el `UseCase` que la origina; la ejecuta la implementación del puerto (§5.7) |
| Lectura agregada (historial, récord, evolución, asistencias) | `UseCase` con proyección; nunca hidratar agregados completos |
| Baja lógica o reactivación de un agregado | caso de uso propio del comando; nunca un `update` genérico (§6.3) |
| Integración externa | `UseCase → interfaz → adapter`, solo si está en el alcance aprobado |
| Dato de otro agregado que el caso de uso necesita | el caso de uso del agregado dueño (por ejemplo `FindUsuarioByIdUseCase`); nunca su repositorio |

La ruta no depende de la complejidad estimada: todo comando pasa por un caso de uso, incluido el CRUD de catálogo, y toda lectura también pasa por un caso de uso. Los criterios tipados son opcionales y no constituyen una segunda operación. Un caso de uso puede ser fino; su valor es el nombre de la intención, el límite transaccional y el test que lo cubre.

Toda lectura puede resolverse con un caso de uso y el puerto de persistencia disponible. El **Query Object** agrupa criterios de entrada si hace falta; el **`QueryBuilder`** es una herramienta opcional de `infrastructure/queries/`. Ninguno sustituye al caso de uso.

Las reglas propias de una entidad o agregado pertenecen a su dominio. Un servicio de dominio se justifica por una regla de negocio que no cabe en una entidad, no por coordinar varios agregados: el `UseCase` coordina, recupera información, invoca entidades o servicios de dominio y delimita la transacción sin redefinir la regla. Controllers, consultas y persistencia no definen ni duplican reglas de negocio.

**El borde de persistencia es obligatorio y no se evalúa caso por caso:** el acceso a datos siempre pasa por un contrato, y no se declara una interfaz nueva por operación si un contrato existente ya cubre lo necesario. Lo que no se admite es apilar capas por encima del puerto: `IPlanRepository -> PlanRepository -> MikroOrmPlanRepository` es el mismo defecto que un repositorio que solo reenvía a un adaptador.

Los **puertos** llevan prefijo `I` y viven en `<nombre>.interface.ts`: `IPlanRepository` en `plan.repository.interface.ts` para operaciones sobre agregados, e `IHistorialEntrenamientosReader` en `historial-entrenamientos-reader.interface.ts` para lecturas especializadas, junto a la operación que la consume. Una interfaz que solo describe la forma de un dato —`DetalleValidacion` en `detalle-validacion.interface.ts`, `Page<T>` en `page.interface.ts`— usa `<nombre>.interface.ts` o `<nombre>.result.ts` según §5.2 y prescinde del prefijo: `I` marca un contrato que alguien implementa. El prefijo es la convención de nombres del proyecto; lo que se evalúa es que el contrato tenga propósito y una sola implementación.

No crear `<capacidad>.service.ts` ni `*-query.service.ts` en `application/`, ni dos capas de delegación cuando una solo reenvía métodos a la otra.

### 5.6 Validación de entrada y frontera DTO → entidad

- Los DTO son **clases** con decoradores de `class-validator`. Los tipos derivados (`PartialType`, `OmitType`, `PickType`, `IntersectionType`) salen de `@nestjs/mapped-types`.
- Un único `ValidationPipe` global, construido por `crearValidationPipe()` en `src/common/presentation/validation/` y registrado en `src/main.ts`. La misma función la usan los arneses e2e: si cada suite arma sus opciones, una prueba verde puede estar midiendo una configuración que ya no es la real.
- `whitelist` con `forbidNonWhitelisted` **rechaza con `400`** toda propiedad no declarada en el DTO, incluidas las de auditoría (§6.2, regla 3). El criterio es el de `class-validator`: una propiedad declarada sin ningún decorador no deja metadatos y se rechaza igual; si debe admitirse tal cual, se marca con `@Allow()`. La respuesta de ese `400` agrega `errores`, con un elemento por campo y el mensaje de la restricción.
- Cada decorador de validación de un DTO declara su `message` en español, porque ese texto es el que el cliente recibe en `errores`. Un test recorre todos los DTO y falla si un decorador no lo declara.
- El DTO valida formato y tipos; **no** valida reglas del gimnasio. Las invariantes son de dominio (§4) y no se duplican en el DTO ni en el controller.
- El DTO no se convierte en entidad de dominio ni se entrega a MikroORM.
- Por defecto, el caso de uso recibe el **DTO de la operación**. No se crea un `<verbo>-<sustantivo>.input.ts` ni se copia el DTO a un tipo paralelo. **Excepción para lecturas:** si hace falta traducir filtros, rangos u otros criterios, una factory estática de presentación recibe el DTO validado y convierte sus valores al Query Object tipado (§5.8). En ese caso, el controller entrega los criterios y el caso de uso no importa el DTO.
- **Firma del caso de uso:** el DTO o los criterios son la entrada de datos. El identificador de ruta y el actor se pasan por separado; el actor va al final cuando corresponde: `execute(dto)`, `execute(dto, actorId)`, `execute(id, dto, actorId)` o `execute(id, query, actorId)`.
- El actor **no** viaja en el DTO (§6.2, regla 3): el caso de uso lo recibe como parámetro propio desde `@ActorActual()`.
- El DTO se importa solo como tipo (`import type`), así `application/` no arrastra `class-validator` ni Swagger en runtime, y nunca se persiste ni se entrega a un puerto (§5.7, §5.9). El caso de uso no vuelve a validar formato: eso sigue en el `ValidationPipe`.
- Quien invoca un caso de uso fuera de HTTP respeta su contrato de entrada: el DTO con los mismos campos o los criterios tipados correspondientes.
- `domain/entities/<agregado>.input.ts` es **otra cosa**: el contrato de construcción de la entidad (`Rol.crear`), no el de la operación de aplicación. Que exista no habilita un Input de operación.
- **Comentarios en el código:** solo lo que no se deduce leyendo el nombre y el tipo —la razón de una decisión, una excepción deliberada, una regla de negocio—. El resto se borra: no se documenta lo que el código ya dice. Tampoco se citan identificadores `RN-nn` ni `HU n` en comentarios, JSDoc ni en las migraciones, salvo que se pida explícitamente; esa trazabilidad vive en el nombre del test (§10).

**Formato y negocio tienen dueños distintos.** El DTO valida la entrada HTTP; la entidad protege sus invariantes. Los criterios de lectura, cuando se usan, expresan filtros sin depender del transporte.

| Artefacto | Vive en | Valida | Conoce |
| --- | --- | --- | --- |
| **DTO** (`CreatePlanDto`) | `presentation/dto/` | Formato, tipos y campos obligatorios con `class-validator` | El contrato del transporte; también el de la operación cuando no hay adaptación a criterios. Nada del dominio. |
| **Entidad o agregado** (`Plan`) | `domain/entities/` | Invariantes del gimnasio | Su propio estado y sus reglas. |

- El controller entrega el DTO o los criterios a `execute()`, siempre sin incorporar el actor en esos datos.
- El caso de uso no usa `class-validator`: el formato ya se validó en el pipe.
- Los puertos de escritura reciben **agregados**, nunca DTOs (§5.7).
- **Factory:** se incorpora solo cuando la construcción lo justifica —datos de varias fuentes antes de invocar la raíz, valores por defecto que deben aplicarse siempre, o un nombre de negocio propio de armado—. No se crea una Factory por entidad: el constructor con validaciones o un método estático nombrado de la raíz cubre la mayoría de los casos. Una Factory no puede saltear invariantes.

### 5.7 Transacciones, integridad y persistencia

- Usar el `EntityManager` contextual y la Unit of Work de MikroORM. El límite transaccional se declara con el decorador `@Transactional()` de MikroORM sobre el método de escritura de la implementación del puerto. No se copian `TypeOrmUnitOfWork` ni decoradores ad hoc de otros frameworks.
- El límite transaccional coincide con el caso de uso que coordina los cambios: él decide qué operaciones forman una unidad. La ejecución —el `@Transactional()` del puerto— pertenece a la implementación del puerto, no a `application/`. Todas las escrituras relacionadas van en el mismo contexto.
- El decorador recibe `context` apuntando al repositorio del propio adaptador (`@Transactional({ context: (self) => self.repositorio })`): así abre la transacción sobre el `EntityManager` que usa la clase y funciona también fuera de una petición HTTP, por ejemplo en el seeder, donde no hay `RequestContext`. Sin ese `context`, el decorador resuelve el `EntityManager` del contexto de la petición y falla fuera de HTTP.
- Dentro del método decorado, escribir siempre por la API del `EntityManager` (`persist`, `find`, el `QueryBuilder` que sale de él): esas llamadas resuelven el contexto transaccional. `getConnection().execute(...)`, el SQL crudo o una conexión tomada aparte no lo resuelven y quedan fuera de la transacción.
- El caso de uso recibe su **puerto** por constructor. `MikroOrmModule.forFeature([...])` se configura en el módulo NestJS (`*.module.ts`) y `@InjectRepository(Entity)` se usa en las clases concretas de `infrastructure/`; ninguno de los dos aparece en los casos de uso. El vínculo puerto → implementación se declara por token en `*.module.ts`.
- Si un comando modifica varios agregados, el puerto expone una **operación con nombre propio** (`createWithDeasignacion(...)`) y su implementación la declara con `@Transactional()` y escribe las dos raíces en la misma transacción. No se inyecta `EntityManager` en `application/` para abrir la transacción a mano.
- Los métodos de escritura del puerto reciben y devuelven **agregados o entidades de dominio**. Recibir un DTO es un error de diseño.
- No llamar `flush()` desde reglas puras del dominio.
- Una lectura previa `exists(...)` **no** garantiza una invariante concurrente: diseñar restricción, índice único parcial o bloqueo en PostgreSQL, y demostrarlo con prueba.
- Los cambios de esquema van solo por migraciones (ver §8), nunca por `schema:update` en producción.

### 5.8 Lecturas (Query Objects opcionales)

- Distinguir comandos de consultas es semántica, no infraestructura: **no** se agrega `@nestjs/cqrs`, `CommandBus`, `QueryBus` ni handlers.
- Toda lectura se implementa mediante un **caso de uso** en `application/use-cases/<verbo>-<sustantivo>.use-case.ts`. Un **Query Object** es un objeto de datos tipado con criterios independientes del transporte: filtros, búsqueda, rango, orden y paginación, según corresponda. Es opcional; no tiene `execute`, no es un provider de NestJS, no inyecta puertos ni accede a persistencia.
- Si la lectura requiere adaptar la entrada, una factory estática `<nombre>-query.factory.ts` traduce el DTO validado a criterios con `fromDto`. Para nuevas factories se prefiere `presentation/factories/`; no se mueven las existentes solo para uniformar la estructura. La factory puede comprobar coherencia de formato, pero no decide invariantes ni autorización. El controller pasa los criterios al caso de uso junto con cualquier identificador o actor que corresponda.
- Los criterios viven con el contrato dueño: `domain/interfaces/` para un repositorio de agregado; junto al caso de uso en aplicación para un puerto especializado. Se pueden nombrar `*.query.ts` o `*.query.interface.ts`, sin renombrar los archivos existentes por convención. El DTO directo sigue siendo válido para lecturas simples (§5.6).
- El caso de uso recibe su puerto por constructor, coordina la lectura y la autorización, y proyecta la respuesta. Se reutiliza el repositorio de agregado si cubre la consulta. Si la lectura requiere una proyección propia de aplicación, declarar un `I<Nombre>Reader` en un archivo de interfaz separado junto al caso de uso; el adaptador vive en `infrastructure/queries/`. Un Query Object no obliga a crear un puerto nuevo.
- **Flujo con criterios:** `Controller + DTO → QueryFactory → Query Object → UseCase → puerto → implementación de infraestructura`. La factory solo devuelve datos. El caso de uso accede a la consulta mediante un único puerto, sin capas que solo reenvíen la llamada.
- `QueryBuilder`, joins, `LEFT JOIN` para relaciones opcionales, filtros dinámicos, agregaciones y proyección de campos viven en `infrastructure/queries/`. Una consulta simple no está obligada a usar `QueryBuilder`.
- El `QueryBuilder` **no cruza el puerto**: si aparece en `application/` o en un controller, el límite está mal trazado.
- Las consultas habituales **excluyen los registros dados de baja** (`deletedAt IS NULL`). El filtro lo aplica la implementación del puerto, no cada operación a mano; incluir el histórico se pide explícitamente en el DTO o en el nombre de la consulta.
- Una lectura no muta estado ni llama `flush()`.
- Récord, última carga y estados temporales del plan se **calculan**; no se persisten como tablas o materializaciones sin justificación aprobada.
- Una proyección que evita cargar el agregado **conserva igual** las reglas de autorización.
- El detalle de optimización de consultas —N+1, joins innecesarios, límites, paginación y orden estable— vive en `docs/agreements/buenas_practicas.md` §5 y no se repite acá.

### 5.9 Antipatrones prohibidos

- Modelo anémico: entidad sin comportamiento y reglas duplicadas en servicios.
- God service o caso de uso con orquestación, HTTP, validación, consultas y SQL mezclados; `<capacidad>.service.ts` en `application/`.
- Interfaz **fuera** del borde de persistencia que envuelve a otro colaborador sin agregar comportamiento, o que existe sin implementación alternativa ni consumidor que la necesite. El puerto de persistencia **no** entra en este antipatrón: es el borde obligatorio y su implementación MikroORM es la única capa de adaptación admitida. Sí es antipatrón apilar `IPlanRepository -> PlanRepository -> MikroOrmPlanRepository`.
- Inyectar `EntityRepository`, `EntityManager` o `QueryBuilder` en `application/`, en un controller o en una regla de dominio.
- Inyectar en un caso de uso el repositorio de un agregado ajeno: el dato se pide al caso de uso del agregado dueño.
- Entregar un DTO a un repositorio, a un puerto o a MikroORM.
- Crear una Factory por entidad, o una Factory que esquiva las invariantes del constructor.
- Filtrar la baja lógica a mano consulta por consulta en lugar de fijarla en la implementación del puerto de lectura.
- Reemplazar el caso de uso por una clase de consulta ejecutable, o agregar una factory, un Query Object o un puerto sin necesidad concreta.
- `try/catch` defensivo que traga la causa, registra y devuelve un resultado vacío, o se repite en cada método sin poder hacer nada distinto de propagar.
- Reglas de negocio en controller o DTO.
- Servicio de dominio por coordinación: crearlo porque la operación toca varios agregados, sin una regla de negocio que justifique la abstracción.
- Regla de negocio duplicada en una lectura: reescribir en la proyección una fórmula o criterio que el dominio ya expresa.
- Transacciones por repositorio cuando el caso de uso completo debe ser atómico.
- Persistir datos que el negocio decidió derivar.
- Exponer entidades ORM con relaciones sensibles o ciclos de serialización.
- Usar subscribers del ORM como escondite de reglas de negocio.
- Un `CatalogoController` único o un submódulo de catálogo que concentre los cinco agregados.

### 5.10 Catálogo de permisos

Un permiso por operación, con la forma `recurso:acción`. Es una convención obligatoria para todo módulo nuevo, y el permiso se agrega en el mismo cambio que expone la operación.

- `recurso` en singular, minúsculas, sin tildes y con guion si es compuesto: `categoria-ejercicio`, `objetivo-plan`.
- `acción` en minúsculas: `crear`, `consultar`, `editar`, `eliminar`, y las operaciones con nombre propio cuando no son CRUD (`reactivar`, `asignar`, `permisos`).
- Un permiso por endpoint o por intención. No se admite uno que agrupe varias operaciones (`rol:gestionar`) ni un nombre de rol: `Administrador` es un rol, no un permiso.
- Las operaciones sobre datos propios conservan los controles de rol, actividad y pertenencia aunque exijan un permiso del catálogo. Las tres consultas de seguimiento exigen `entrenamiento:consultar`; ese permiso no habilita consultar datos ajenos ni reemplaza `Alumno.puedeSerConsultadoPor`.
- Cada permiso nuevo entra en `NOMBRES_PERMISO` (`domain/catalogos.ts`), en `PERMISOS_INICIALES` del seed y en la asignación de los roles que lo necesitan, en el mismo cambio que crea el endpoint y con su test. Un permiso sin endpoint no se agrega: nadie puede ejercerlo.
- Un nombre del catálogo no se renombra después, así que la convención se aplica desde el alta.
- **Excepción autorizada (`complete-permission-catalog`):** se anticipan los 33 permisos de gestión definidos en ese cambio para planes, alumnos, profesores y los cinco catálogos, aun sin endpoint. Se incorporan a `NOMBRES_PERMISO` y `PERMISOS_INICIALES`, sin modificar los roles ni sus asignaciones predeterminadas o existentes. La asignación de estos permisos y cada endpoint quedan para su cambio correspondiente; las operaciones sobre datos propios siguen resolviéndose por rol y pertenencia.
- **Ampliación autorizada sin OpenSpec:** se agregan al catálogo y al seed `plan:consultar`, `entrenamiento:crear` y `entrenamiento:consultar` (**43 permisos iniciales en total**). `entrenamiento:editar` y `entrenamiento:finalizar` no forman parte del catálogo: se incorporan en el cambio que exponga la operación correspondiente. Esta excepción permite declarar permisos para esas operaciones sobre datos propios; no sustituye los controles de rol, actividad o pertenencia ni modifica roles o asignaciones.

Recursos ya definidos por las historias pendientes, con la acción de cada una: `plan`, `alumno`, `profesor`, `ejercicio`, `categoria-ejercicio`, `material`, `unidad` y `objetivo-plan`.

### 5.11 Paginación

La paginación está resuelta en `common/` y **no se reimplementa por módulo**. Todo listado paginado se apoya en estos componentes tal como están; no se crea una variante propia.

Por requisito de la cátedra, los query helpers son clases sin estado con un único método estático: `PaginationQueryHelper.applyPagination(...)` y `PartialMatchQueryHelper.buildPartialMatchCondition(...)`. No necesitan instancias ni registro como providers de NestJS.

- **`PaginationDto`** (`common/presentation/dto/pagination.dto.ts`) declara `page` y `limit` como query params con `class-validator`: página 1 y 10 filas por defecto, techo de 100. Un DTO de listado propio lo extiende y agrega sus filtros; nunca redeclara `page` ni `limit`.
- **`skip`/`take`:** `PaginationQueryHelper.applyPagination` (`common/infrastructure/queries/pagination-query-helper.ts`) calcula `offset = (page - 1) * limit`, aplica `limit`/`offset` y devuelve la consulta lista para ejecutar; no ejecuta ni proyecta. Es el único lugar con esa aritmética y vive en `infrastructure/`. La ejecución queda en la implementación del puerto.
- **`Page<T>`** (`common/application/pagination/page.interface.ts`) es el sobre único: `{ items, page, limit, totalPages }`, con `totalPages = Math.ceil(total / limit)`. El total de filas no se expone.
- **Ejecución y proyección:** en un listado nuevo o adaptado a esta convención, el puerto aplica paginación en persistencia y devuelve `{ items, total }` con las filas de la página y el conteo de todas las coincidencias, sin límite ni desplazamiento. El caso de uso mapea las filas y llama a `toPage(items.map(mapper), total, query)`. El mapper no se pasa a `PaginationQueryHelper.applyPagination`. Los consumidores existentes de `Page<T>` desde persistencia, como `listarAsignados` (HU 22), conservan `mapPage` y quedan para una migración progresiva; no se cambian por un refactor ajeno.
- **El puerto de lectura recibe valores** —`{ page, limit }` y los filtros—, nunca el DTO (§5.9). Ni el `QueryBuilder` ni `PaginationQueryHelper.applyPagination` cruzan hacia `application/`.
- Un listado paginado no obliga a un Query Object: el caso de uso y el puerto de lectura alcanzan, y el Query Object sigue siendo opcional (§5.8).

### 5.12 Búsqueda por coincidencia parcial

La búsqueda de texto por contenido (`%texto%`) está resuelta en `common/` y **no se reimplementa por módulo**.

- **`PartialMatchQueryHelper.buildPartialMatchCondition`** (`common/infrastructure/queries/partial-match-query-helper.ts`) devuelve la condición: recibe el término y una o más columnas de texto y arma un `$or` con `$like` sobre `lower(unaccent(columna))`. Recorta el término, lo envuelve en comodines y escapa `%`, `_` y `\`; un término vacío devuelve `{}`, que no agrega cláusula.
- **Normalización:** compara la base, así que ignora mayúsculas y diacríticos en la columna y en el patrón: `extension` encuentra `Extensión`. La extensión `unaccent` se crea en su migración.
- **Columnas, no propiedades:** recibe el nombre de la columna en snake_case; un nombre camelCase falla con un error explícito. No resuelve joins: si la búsqueda cruza entidades, la unión y la condición se resuelven en infraestructura.
- **Rendimiento:** `%texto%` no usa btree. Si una búsqueda se vuelve pesada, el índice es un GIN `pg_trgm` sobre la misma expresión.
- Devuelve un `QBFilterQuery`, así que compone con `find`/`findOne` y con `PaginationQueryHelper.applyPagination`; no ejecuta ni proyecta.

## 6. Auditoría de entidades

Toda entidad persistente registra **quién** creó, editó y eliminó cada fila. Es un requisito transversal del modelo: cada entidad declara las seis columnas de §6.1 y el flujo de aplicación que la crea o la modifica las completa. No hay base abstracta compartida ni suscriptor central; la repetición entre entidades es una decisión explícita del proyecto. Lo que no se negocia son los campos ni las reglas de esta sección.

Esta convención se incorporó por decisión explícita del usuario como documentación: no requiere un cambio de OpenSpec propio, pero obliga a que todo cambio posterior que cree o modifique una entidad la cumpla.

### 6.1 Campos obligatorios

Toda entidad hereda estas seis columnas. Las propiedades se escriben en camelCase; la estrategia de nombres por defecto de MikroORM las mapea a snake_case en la base.

| Propiedad | Tipo | Alta | Edición | Baja |
| --- | --- | --- | --- | --- |
| `createdAt` | `Date` | requerido | — | — |
| `createdById` | `number` | requerido | — | — |
| `updatedAt` | `Date \| null` | `null` | requerido | — |
| `updatedById` | `number \| null` | `null` | requerido | — |
| `deletedAt` | `Date \| null` | `null` | `null` | requerido |
| `deletedById` | `number \| null` | `null` | `null` | requerido |

- En el alta, `updatedAt` y `updatedById` quedan en `null`: todavía no hubo edición. Toda lectura que necesite el último responsable usa `COALESCE(updatedAt, createdAt)` y `COALESCE(updatedById, createdById)`.
- `deletedAt` y `deletedById` en `null` significan "la fila no está dada de baja". Se completan juntos o no se completa ninguno.
- `createdById`, `updatedById` y `deletedById` referencian al **actor** (`Usuario`) por identificador, nunca por nombre ni email: un nombre suelto no es auditable.

### 6.2 Reglas de implementación

1. **Cada entidad los declara; el caso de uso los completa.** Las seis columnas se declaran en la entidad y las completa el flujo de aplicación que la crea o la modifica, nunca el controlador ni un método de la entidad. La razón es que ninguno de los dos datos existe dentro del agregado: el actor es el identificador de un `Usuario` —otro agregado, §5.4— y solo llega por el contexto de autenticación (§6.2, regla 2), y el instante lo decide la operación que abre la transacción (§5.7), no la construcción. A eso se suma que el alta y la edición son asimétricas —`updatedAt` y `updatedById` quedan en `null` al alta—, así que una entidad que completara su propia auditoría tendría que saber si está naciendo o siendo editada, y una alta sin sesión, como la carga inicial, tendría que inventar un actor que la regla 2 prohíbe. La repetición entre entidades es deliberada: no se centraliza en una base abstracta, que heredaría las columnas pero no el actor, ni en un suscriptor del ORM, que ata la auditoría al ORM y al contexto de la petición y esconde la escritura donde no se lee (§5.9). El costo aceptado son dos líneas por alta y tres por edición, visibles en el caso de uso que las escribe.
2. **El actor sale del contexto de autenticación.** Jamás del body, del query string ni de un DTO. Si no hay actor identificado, la operación se rechaza; no se inventa un usuario "sistema" salvo en procesos internos explícitamente declarados.
3. **El cliente no puede escribirlos.** Los DTOs de entrada no exponen estos campos y, si llegan en el payload, se rechazan con `400` y una entrada de `errores` que nombra la propiedad (`ValidationPipe` global con `whitelist` y `forbidNonWhitelisted`; §5.6).
   **Excepción (`deactivate-alumno`):** `DELETE /api/alumnos/:id` no consume ni valida los campos del cuerpo. Si recibe un cuerpo JSON válido, no lo usa; el actor de auditoría sale únicamente de la sesión.
4. **Nada de escrituras que salten el flujo.** `updateMany`, `nativeUpdate` o SQL crudo no pasan por el caso de uso y dejan la auditoría desactualizada. Si un caso de uso los necesita, actualiza `updatedAt` y `updatedById` explícitamente dentro de la misma transacción.
5. **UTC.** Las fechas se persisten en UTC (`timestamptz`) y se serializan en ISO-8601 con zona.
6. **La auditoría no se edita.** Ningún endpoint ni caso de uso modifica estos campos después de escritos; `createdAt` y `createdById` son inmutables por definición.

**Excepción autorizada (`restore-password`):** emitir o reemplazar un enlace de restauración actualiza solo el hash y el vencimiento, sin modificar la auditoría de `Usuario`. La solicitud no acredita al titular. Al confirmar, el token válido acredita al `Usuario` al que está vinculado exclusivamente para cambiar su contraseña. El caso de uso toma de ahí el actor, completa `updatedById` y `updatedAt` y persiste ambos en la misma transacción que cambia la contraseña y consume el token. No se admite un actor del payload ni se emite una sesión.

### 6.3 Eliminación y trazabilidad

- **Baja lógica por defecto.** Cuando la entidad conserva historial o está referenciada por otras (alumno, profesor, plan, entrenamiento), eliminar significa completar `deletedAt` y `deletedById` y actualizar `updatedAt` y `updatedById` en la misma escritura. La fila permanece y con ella queda el rastro de quién la dio de baja.
- **Exclusión en las consultas habituales.** Los registros dados de baja no aparecen en listados, búsquedas, reportes ni validaciones de existencia. El filtro `deletedAt IS NULL` lo aplica la implementación del puerto de lectura (§5.8), no cada consulta a mano; incluir el histórico se pide explícitamente. Las comprobaciones de negocio también excluyen: no se crea un plan sobre un alumno dado de baja.
- **Borrado físico** solo en catálogos sin referencias y cuando la historia no importa (por ejemplo, una máquina nunca usada). Al borrar la fila desaparece su auditoría: si el dominio exige conservarla, la baja debe ser lógica.
- **Índices únicos sobre entidades con baja lógica:** un `UNIQUE` plano queda bloqueado por la fila dada de baja. Usar índices parciales (`WHERE deleted_at IS NULL`).
- **Reactivación explícita.** Volver a poner `deletedAt` y `deletedById` en `null` es un caso de uso con nombre propio, no un update genérico, y actualiza `updatedAt` y `updatedById` como cualquier otra edición. La reactivación conserva el historial previo.

## 7. Testing y verificación

La estrategia —qué se prueba por capa, nivel mínimo, prioridades, aislamiento, cobertura esperada y trazabilidad de casos— está en `docs/agreements/testing.md` y se aplica al escribir o modificar pruebas. Esta sección fija los comandos y las reglas operativas que la complementan.

- Tests unitarios colocados junto al código, con sufijo `.spec.ts`.
- Tests e2e en `test/`, con sufijo `.e2e-spec.ts`.
- Todo cambio de comportamiento sigue test-first: primero un test que falla (RED), luego la implementación (GREEN), luego refactor.
- Cada test debe verificar todos los efectos observables de la regla (salida, error, datos persistidos) y pasar por la interfaz pública.
- Toda entidad nueva cubre alta, edición y baja verificando los seis campos de auditoría (§6.1) a través de la interfaz pública del caso de uso que ejecuta la operación y, cuando corresponda, de la persistencia; incluye que el actor provenga del contexto de autenticación y no del payload.
- **Qué probar por capa:** el detalle y las prioridades están en `docs/agreements/testing.md` §3. Dominio: invariantes del agregado. Aplicación: autorización, orquestación, solapamientos y coordinación de atomicidad y rollback; usar un doble del puerto y verificar criterios, agregados o proyecciones según el contrato. Si una factory de presentación traduce valores con casos relevantes, probar esa traducción de forma pura; el Query Object no se ejecuta. Persistencia y consultas: restricciones, concurrencia, auditoría, filtros, baja lógica, joins opcionales, orden y paginación sobre PostgreSQL real. HTTP: DTO, guards, códigos y contratos de error.
- No dar por probada la integridad transaccional haciendo mocks del ORM. En aplicación se usa un doble del puerto; la integridad se prueba contra PostgreSQL real. Si PostgreSQL real no está disponible, se reporta el bloqueo de infraestructura y se deja el test sin ejecutar: nunca se declara verde ni se sustituye por un mock, un `skip` o una aserción vacía.
- Antes de declarar terminada una tarea: `yarn typecheck && yarn lint && yarn test`.
- Ejecutar `yarn test:e2e` cuando el cambio toque HTTP, base de datos o configuración de la aplicación.
- No desactivar ni saltear tests para "dejar todo en verde". Si un test falla por una causa preexistente, documentarlo con evidencia.

## 8. Base de datos y migraciones

- Los cambios de esquema son de alto riesgo: requieren un cambio de OpenSpec con su `design.md` y una estrategia de rollback.
- Toda migración que crea o altera una entidad incluye las seis columnas de auditoría (§6.1). Su nulabilidad se define en el `design.md` del cambio; una vez que exista la capacidad de identidad, las columnas de alta (`createdAt`, `createdById`) son `NOT NULL` y las de edición (`updatedAt`, `updatedById`) permanecen nullables hasta la primera edición.
- Toda tabla cuenta con al menos un índice, y el que PostgreSQL genera para la clave primaria alcanza. Los índices adicionales sobre claves foráneas y sobre campos usados con frecuencia en búsquedas, filtros y ordenamientos se evalúan según las consultas reales de la capacidad y el rendimiento esperado, no por una lista genérica de columnas candidatas.
- Los índices se definen en las migraciones de MikroORM, igual que el resto del esquema; un índice derivado de decoradores o del snapshot se incorpora a la migración correspondiente y nunca se crea por `schema:update`.
- No crear índices redundantes o innecesarios: los que repiten el prefijo de otro índice, duplican lo que ya garantiza un `UNIQUE` o no tienen consulta que los justifique incrementan el costo de `INSERT`, `UPDATE` y `DELETE`. Los índices únicos parciales de §6.3 no se reemplazan por índices planos.
- Nunca editar una migración ya aplicada. Crear una nueva.
- Nunca ejecutar operaciones destructivas (`DROP`, `TRUNCATE`, borrado de datos) sin aprobación explícita del usuario.
- Las credenciales viven en `.env` (ignorado por git). Nunca commitear `.env` ni secretos.

## 9. Conventional Commits

Todos los commits siguen [Conventional Commits](https://www.conventionalcommits.org/). Los mensajes se escriben en inglés, en modo imperativo.

### 9.1 Formato

```text
<type>(<scope>): <subject>

<body>

<footer>
```

- `subject`: imperativo, minúsculas, sin punto final, encabezado total ≤ 72 caracteres.
- `body`: qué y por qué, no cómo; líneas ≤ 72 caracteres.
- `footer`: referencias y breaking changes.

### 9.2 Tipos permitidos

| Tipo | Uso |
| --- | --- |
| `feat` | Nueva funcionalidad |
| `fix` | Corrección de un defecto |
| `docs` | Documentación, incluidos artefactos OpenSpec |
| `style` | Formato sin cambio de comportamiento |
| `refactor` | Cambio interno sin alterar comportamiento |
| `perf` | Mejora de rendimiento |
| `test` | Tests nuevos o corregidos |
| `build` | Build, dependencias o herramientas |
| `ci` | Configuración de integración continua |
| `chore` | Tareas de mantenimiento |
| `revert` | Reversión de un commit anterior |

### 9.3 Scopes

Usar un scope corto que identifique el área afectada. Ejemplos: `api`, `domain`, `db`, `auth`, `config`, `openspec`, `deps`, `test`.

### 9.4 Reglas

- Un commit = una unidad lógica de trabajo. No mezclar refactors no relacionados ni cambios de formato masivos.
- El código, sus tests y su documentación van en el mismo commit.
- Todo commit que implementa un cambio de OpenSpec incluye el footer `Refs: openspec/changes/<change-name>`.
- El commit de archivado usa `chore(openspec): archive <change-name>`.
- Los breaking changes se marcan con `!` en el tipo/scope y un footer `BREAKING CHANGE: <descripción>`.
- Sin atribución de IA: nunca agregar `Co-Authored-By` ni trailers equivalentes.
- No hacer `push`, abrir PR ni mergear sin pedido explícito del usuario.

### 9.5 Ejemplos

```text
feat(domain): add weekly prescription value object

Refs: openspec/changes/add-plan-builder
```

```text
fix(api): reject duplicate exercise in same session

Refs: openspec/changes/register-training
```

```text
test(domain): cover duplicate exercise name
```

```text
docs(openspec): add proposal for plan builder

Refs: openspec/changes/add-plan-builder
```

```text
feat(db)!: rename plan date columns

BREAKING CHANGE: migrations and queries must use starts_at/ends_at.
```

## 10. Git y revisión

El repositorio sigue **GitFlow** adaptado al flujo de OpenSpec. `main` conserva las versiones estables y `develop` integra el trabajo en desarrollo; ninguna de las dos recibe commits directos.

- **`main`:** versiones estables. Solo recibe merges de `develop` y de `hotfix/*`.
- **`develop`:** integración del trabajo en desarrollo. Es la rama base de `feature/*` y `fix/*`.
- **`feature/<change-name>`:** funcionalidad, creada desde `develop` y devuelta a `develop` mediante PR. `<change-name>` es el nombre en kebab-case del cambio de OpenSpec, así la rama y el cambio comparten identidad (`feature/add-plan-builder`).
- **`fix/<change-name>`:** corrección durante el desarrollo, creada desde `develop` y devuelta a `develop` mediante PR. Si altera comportamiento, necesita su cambio de OpenSpec igual que una funcionalidad.
- **`hotfix/<nombre>`:** incidencia urgente sobre una versión estable. Nace de `main` y se integra a `main` y a `develop`, para que la corrección no se pierda en la próxima versión. No exime del flujo de OpenSpec ni de las verificaciones de §7.
- Mantener cada rama acotada a su cambio y sincronizada con su rama base antes de abrir el PR.
- Antes de commitear: `yarn typecheck && yarn lint && yarn test`.
- Revisar `git diff` completo antes de cada commit; no commitear archivos generados ni secretos.
- No usar `--no-verify` para saltear hooks.
- **Trazabilidad en el PR:** todo Pull Request declara la historia de usuario que implementa en una línea `HU: <n>` y las reglas de negocio afectadas en una línea `Reglas: RN-01, RN-05`, en la sección *Trazabilidad* de la plantilla de Pull Request del repositorio. El gate de CI (`scripts/check-rules.mjs`) exige que cada regla declarada tenga al menos un test que pase, identificado en el nombre del test con el tag `[RN-nn]`. La línea `HU:` es la que permite calcular el Lead Time, que termina con el merge del PR a `develop`. Con `workflow_dispatch` y `enforce_all_rules` se exige el 100% de las reglas vigentes antes del despliegue final.
- El push, la creación de PR, el tag y el merge son decisiones del usuario.
- **Estado inicial del PR.** Abrir los PR listos para revisión por defecto. Usar el modo borrador solo si el usuario lo pide explícitamente.

## 11. CodeGraph

El proyecto tiene un índice de CodeGraph en `.codegraph/` (datos locales, no se commitean).

- Para preguntas estructurales (arquitectura, flujos, impacto de un cambio, referencias), usar `codegraph_explore` o `codegraph explore` antes de búsquedas amplias con `grep`/`find`.
- Después de editar código, ejecutar `codegraph sync -q .` antes de confiar en consultas del CLI.
- Cada worktree necesita su propio índice; nunca copiar ni symlinkear `.codegraph/`.

## 12. Seguridad

- No leer ni exponer `.env`, credenciales, claves ni tokens.
- No ejecutar comandos remotos (`ssh`, `scp`, `rsync`) ni publicar artefactos sin autorización explícita.
- Ante una operación destructiva o irreversible, detenerse y pedir aprobación.
