# Design

## Context

Ver `proposal.md`. El agregado `Plan` y su esquema ya existen (`src/modules/planes/domain/` y `src/migrations/Migration20261122180000.ts`), pero no hay módulo NestJS, casos de uso, puertos ni endpoint. `Plan` hoy es solo un modelo de persistencia: no valida sus invariantes ni calcula la fecha de fin. `Alumno` y `Profesor` ya tienen módulo y casos de uso tras `add-entrenamiento-queries`; `ObjetivoPlan` no tiene módulo.

La búsqueda de ejercicios (`add-ejercicio-search`) ya está implementada en el código aunque su cambio no esté archivado: `GET /api/ejercicios` existe y `EjerciciosModule` está registrado. HU 1 lo consume para seleccionar ejercicios, pero necesita además resolver un conjunto de ejercicios por identificador dentro del alta en una sola lectura; el filtro global `bajaLogica` ya excluye los dados de baja.

## Goals / Non-Goals

**Goals:**

- Un módulo `planes` con el alta, siguiendo los límites de `AGENTS.md` §5.
- Invariantes del agregado dentro de `Plan`, con un único punto de construcción.
- Garantías de numeración y no solapamiento a nivel de base, seguras ante altas concurrentes.
- Lecturas de apoyo mínimas en `alumnos`, `profesores`, `objetivos-plan` y `ejercicios`.

**Non-Goals:**

- Edición, eliminación, consulta del plan vigente e historial (HU 3 a HU 6).
- Copia en el servidor: el cliente consulta el plan con la lectura de HU 3 y reenvía el alta.
- Cambiar la nulabilidad de `rir` y `segundosDeDescanso` en la base (ver DW-10 en `proposal.md`).
- Un CRUD de catálogo o de personas: solo las lecturas que HU 1 necesita.

## Decisions

### D1. Módulos y bordes

- `PlanesModule`: controller, `CreatePlanUseCase`, `IPlanRepository` + adaptador MikroORM, mappers, resultados, DTO y Swagger.
- `AlumnosModule`: reutiliza `FindAlumnoByIdUseCase` y `FindAlumnoActivoByUsuarioIdUseCase`; suma `ListAlumnosAsignadosUseCase` con `IAlumnosAsignadosReader` en `application/use-cases/`.
- `ProfesoresModule`: reutiliza `FindProfesorActivoByUsuarioIdUseCase`.
- `CatalogoModule`: suma `ObjetivosPlanModule` (`ListObjetivosPlanUseCase`, `FindObjetivoPlanByIdUseCase`) y exporta `FindEjerciciosByIdsUseCase` desde `EjerciciosModule`.
- `PlanesModule` importa los módulos dueños y consume sus casos de uso; nunca sus repositorios. `AppModule` registra `PlanesModule`; `AlumnosModule` y `ProfesoresModule` ya están registrados.

Alternativa descartada: inyectar `IAlumnoRepository` o `IProfesorRepository` en `CreatePlanUseCase`. Viola «un agregado, un puerto» y deja las reglas del dueño fuera de su módulo.

### D2. Construcción del agregado

`Plan.crear(datos: CrearPlan): Plan` es el único punto de construcción y concentra RN-01 a RN-07:

- normaliza el comentario (recorta; vacío → `null`) y valida la fecha de calendario;
- exige 4 a 12 semanas y 1 a 5 días;
- exige movilidad y core con al menos un ejercicio y cada día con fuerza no vacía;
- exige que `movilidad ∪ core ∪ fuerza(día)` no repita ejercicio en ningún día, y que movilidad y core tampoco se repitan entre sí;
- exige exactamente `cantidadSemanas` prescripciones, con `nroSemana` derivado de la posición y los cuatro datos con rango válido;
- calcula `fechaHasta = fechaDesde + (semanas * 7 - 1)` días y `fechaRegistro = ahora`;
- crea `EjercicioPlanificado`, `DiaDelPlan` y `PrescripcionSemanal` con el mismo actor y el mismo instante de alta.

`Plan.crear` no asigna `numeroPlan`: depende del historial persistido y lo completa la operación de puerto (D3). El tipo `CrearPlan` vive en `domain/entities/plan.input.ts` y no es un DTO de aplicación.

Alternativa descartada: validar en el DTO o en el caso de uso. Duplicaría reglas y dejaría el agregado anémico (`AGENTS.md` §5.9).

### D3. Numeración y solapamiento atómicos

`IPlanRepository.registrar(plan: Plan): Promise<Plan>` es una operación de puerto con nombre propio, `@Transactional({ context: (self) => self.repositorio })` en el adaptador. Dentro de la transacción:

1. `select pg_advisory_xact_lock(1, :alumnoId)` serializa las altas del mismo alumno sin bloquear a los demás.
2. `select coalesce(max(numero_plan), 0) + 1 ... where alumno_id = :id` sobre todos los planes, incluidos los dados de baja, y lo asigna con `plan.asignarNumero(numero)`.
3. Rechaza con `ErrorSemantico('conflicto', 'PLAN_SOLAPADO', ...)` si otro plan no dado de baja del alumno se cruza en fechas inclusivas.
4. Persiste el agregado completo con `em.persist(plan)`.

Las restricciones de D4 son la garantía de última instancia: si una ejecución las viola, la transacción falla y el error se traduce a `409`.

La regla de solapamiento inclusivo también se expresa en el dominio con `Plan.abarcaRangoDeFechas(fechaDesde, fechaHasta)` y pruebas de extremos. La garantía atómica sigue siendo la exclusión de PostgreSQL dentro de `registrar`, sin una lectura previa no atómica.

Alternativas descartadas:

- Verificar en el caso de uso antes de escribir: es una carrera entre dos peticiones.
- Aislamiento `SERIALIZABLE`: obliga a reintentos y afecta a toda la transacción por una sola regla.
- Bloquear la fila de `Alumno`: introduce una dependencia del adaptador de `Plan` sobre otra tabla de agregado y no aporta sobre el lock de aplicación.

### D4. Restricciones de base

Nueva migración:

- `alter table "plan" add column "comentario" text null;`
- `create extension if not exists "btree_gist";`
- `alter table "plan" add constraint "plan_alumno_periodo_exclude" exclude using gist ("alumno_id" with =, daterange("fecha_desde", "fecha_hasta", '[]') with &&) where ("deleted_at" is null);`
- `create unique index "plan_alumno_numero_unique" on "plan" ("alumno_id", "numero_plan") where "deleted_at" is null;`

`btree_gist` está marcada como extensión confiable en PostgreSQL 13+, así que el dueño de la base puede crearla sin superusuario. La migración de bajada elimina el índice, la restricción y la columna; no elimina la extensión, porque puede estar en uso por otras restricciones.

### D5. `Plan.comentario`

Se agrega `@Property({ type: 'text', nullable: true }) comentario: string | null = null` a la entidad y la columna en la migración. No se agrega a las respuestas de otras operaciones porque no existen todavía.

### D6. Resolución de referencias

En `CreatePlanUseCase`, en este orden:

1. `FindProfesorActivoByUsuarioIdUseCase(actorId)` → perfil activo o `403 PROFESOR_NO_ACTIVO`.
2. `FindAlumnoByIdUseCase(dto.alumnoId)` → `404 ALUMNO_NO_ENCONTRADO`; si no está activo, `409 ALUMNO_NO_ACTIVO`; si `profesorAsignado.id !== profesor.id`, `403 ALUMNO_NO_ASIGNADO`.
3. `FindObjetivoPlanByIdUseCase(dto.objetivoId)` → `400 OBJETIVO_NO_DISPONIBLE` si no existe o está dado de baja.
4. `FindEjerciciosByIdsUseCase(ids)` → `400 EJERCICIO_NO_DISPONIBLE` si falta alguno o está dado de baja; el caso de uso de ejercicios devuelve solo vigentes.
5. `Plan.crear(...)` y `planRepository.registrar(plan)`.

`FindAlumnoByIdUseCase` devuelve el agregado con `profesorAsignado` cargado, porque el alta necesita la referencia para `plan.alumno`. Es el mismo patrón que `FindUsuarioByIdUseCase`.

### D7. Copia de plan

La copia es un flujo del cliente sobre la lectura de plan de HU 3: el profesor consulta un plan visible, el front precarga el formulario, el profesor ajusta y envía `POST /api/planes`. Este cambio no expone endpoint ni lógica de copia en el servidor.

RN-13 ya no aplica: el profesor puede copiar un plan de cualquier alumno que tenga asignado, sin importar el autor. La copia sigue siendo un flujo del cliente sobre la lectura visible y el servidor acepta el alta nueva con cualquier contenido válido. Copiar un plan que no sea el vigente requiere la lectura de historial de HU 4 o HU 5.

### D8. Fotos de ejercicios

`CreatePlanUseCase` resuelve una sola vez la URL vigente de cada ejercicio con `ResolveFotoUrl` (`resolverFotosDelPlan`), el colaborador común que ya usan `Ejercicios` y `Entrenamientos`, y le pasa el mapa al mapper. El mapper no depende del almacenamiento. Un ejercicio sin foto devuelve `null`.

### D9. Autorización y seed

- Permisos por ruta: `plan:crear` (`POST /api/planes`), `alumno:consultar` (`GET /api/alumnos/asignados`), `objetivo-plan:consultar` (`GET /api/objetivos-plan`) y `ejercicio:consultar` (`GET /api/ejercicios`, ya existente). `plan:consultar` pertenece a la lectura de HU 3.
- El rol `Profesor` recibe `plan:crear`, `alumno:consultar`, `ejercicio:consultar` y `objetivo-plan:consultar` en `ROLES_INICIALES`.
- Como el seed actual solo crea roles faltantes y no reconcilia permisos de roles existentes, `runCatalogoIdentidad` suma una reconciliación idempotente: para cada rol inicial, resuelve el rol persistido y, si le faltan permisos, llama `ReplaceRolPermisosUseCase` con la unión de los existentes y los esperados. Nunca quita permisos asignados manualmente. Alternativa descartada: recrear el rol, que perdería asignaciones y rompería usuarios existentes.

### D10. Auditoría

`createdById` y `createdAt` salen de `@ActorActual()` y del instante de la operación, nunca del cuerpo. Los hijos del agregado heredan ambos. `updatedAt`/`updatedById` y `deletedAt`/`deletedById` quedan en `null` en el alta. El `ValidationPipe` global rechaza `numeroPlan` y cualquier campo de auditoría con `400`.

### D11. Errores

`ErrorSemantico` con categorías existentes: `entrada_invalida` → 400, `prohibido` → 403, `no_encontrado` → 404, `conflicto` → 409. Códigos estables: `PROFESOR_NO_ACTIVO`, `ALUMNO_NO_ENCONTRADO`, `ALUMNO_NO_ACTIVO`, `ALUMNO_NO_ASIGNADO`, `OBJETIVO_NO_DISPONIBLE`, `EJERCICIO_NO_DISPONIBLE`, `PLAN_SOLAPADO`, más los de las invariantes de `Plan` (`PLAN_DIAS_FUERA_DE_RANGO`, `PLAN_BLOQUE_VACIO`, `EJERCICIO_REPETIDO_EN_DIA`, `PRESCRIPCIONES_INCOMPLETAS`, `PRESCRIPCION_INVALIDA`, `DURACION_FUERA_DE_RANGO`).

### D12. DTO y contrato

`CreatePlanDto` con `class-validator` y mensajes en español: `fechaDesde` (`YYYY-MM-DD`), `cantidadSemanas` (4..12), `alumnoId`, `objetivoId`, `comentario?` (máx. 1000), `movilidad[]`, `core[]`, `dias[].fuerza[]` y `prescripcionesSemanales[]` con `series`, `cantidadObjetivo`, `rir` y `segundosDeDescanso` obligatorios. El orden de un bloque es la posición en el arreglo (1-based); no se acepta un campo `orden`. La ruta `GET /api/alumnos/asignados` se declara antes de cualquier ruta con parámetro en su controller para que `asignados` no se interprete como un identificador.

### D13. Pruebas

- **Dominio**: unitarias de `Plan.crear` por cada invariante y límite, con tag `[RN-nn]`.
- **Aplicación**: unitarias de `CreatePlanUseCase` (orden de resolución, errores de perfil/pertenencia, armado del agregado), con dobles de puertos y almacenamiento. La numeración y el solapamiento no se prueban con mocks: son de persistencia.
- **Persistencia**: integración con PostgreSQL 18 y Testcontainers para numeración sucesiva (incluidos dados de baja), solapamiento inclusivo, restricciones de exclusión y unicidad, y dos altas concurrentes donde solo una gana. Migración arriba/abajo y presencia de `comentario`.
- **Endpoints**: e2e con la aplicación NestJS para alta exitosa, `400` de DTO/`numeroPlan`, `401`, `403`, `409` de solapamiento, listados de alumnos y objetivos con filtros y paginación, y foto en las respuestas.
- Los casos de sistema manuales (buscar al presionar Enter, ver foto en la interfaz) quedan para la integración del frontend, como en `add-ejercicio-search`.

## Risks / Trade-offs

- [La migración falla si hay planes solapados preexistentes] → el `ALTER TABLE` aborta con un error claro de PostgreSQL; el despliegue debe resolver los datos manualmente. El seed actual tiene un plan por alumno y no hay datos productivos.
- [`btree_gist` no disponible en el entorno] → es una extensión confiable en PostgreSQL 13+; si el rol no puede crearla, la migración falla antes de tocar datos y se reporta el bloqueo en lugar de degradar la garantía.
- [El lock de aplicación usa un namespace fijo] → se documenta la constante `1` como namespace de planes y se usa la misma en toda escritura futura.
- [El seed reconcilia permisos] → la unión nunca quita permisos, pero un rol con permisos personalizados conserva los suyos; no se reconstruye el rol.
- [El número de plan no se reutiliza tras una baja lógica] → es la regla declarada en la spec y la que ya usa el seed.

## Migration Plan

1. `yarn db:migration:create` y completar la migración de D4.
2. `yarn db:migration:up` sobre PostgreSQL temporal; verificar columnas, restricción e índice.
3. Rollback: `yarn db:migration:down` elimina índice, restricción y columna; deja `btree_gist` instalada.
4. Reaplicar y ejecutar `yarn db:migration:check`.

## Open Questions

Ninguna que cambie las specs, el enfoque o las tareas. El límite de 1000 caracteres del comentario es una decisión técnica de este cambio y se puede ajustar sin tocar el contrato observable.

## Deuda técnica

- El orden de los días del plan se deriva de la posición enviada, no de una elección explícita del usuario (`DiaDelPlan`); revisar el modelo.
- Las validaciones de `fechaHasta` y de la prescripción semanal viven en `PlanValidator`; evaluar si corresponden al agregado o al VO.
- Traducción de las violaciones de exclusión/único de PostgreSQL (`23P01`/`23505`) a `409`: mejora de robustez pendiente en `MikroOrmPlanRepository`.
- `Plan.abarcaRangoDeFechas` expresa el solapamiento inclusivo con pruebas de extremos, pero el alta no lo invoca: `registrar` sigue garantizando la no superposición con el lock por alumno y la exclusión de PostgreSQL, por atomicidad. Tradeoff: la regla queda en el dominio como contrato testeado, pero no se usa en la ruta de escritura para no reemplazar la garantía atómica por una lectura previa no atómica.
