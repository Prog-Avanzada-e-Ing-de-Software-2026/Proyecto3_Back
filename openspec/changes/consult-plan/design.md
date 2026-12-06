# Design

## Context

Ver `proposal.md`. El agregado `Plan` y su esquema existen. `register-plan` (HU 1) agrega el módulo NestJS, el alta y `GET /api/alumnos/asignados`. `add-entrenamiento-queries` ya introdujo `ResolveActorPerfilHelper`, que resuelve el perfil activo del usuario como alumno o profesor, y `ResolveFotoUrl`, que firma la foto vigente de un ejercicio. Esta lectura reutiliza esos colaboradores y no crea módulos nuevos.

## Goals / Non-Goals

**Goals:**

- Una lectura autorizada del plan vigente para el alumno titular o su profesor asignado.
- Reutilizar el módulo, los casos de uso y los helpers existentes.
- Garantizar el orden de la estructura y la foto firmada de cada ejercicio.

**Non-Goals:**

- Historial de planes (HU 4), planes futuros (HU 5) y edición o eliminación (HU 6).
- Copia en el servidor: el cliente consulta y envía el alta de `register-plan`.
- Migraciones: el esquema no cambia.

## Decisions

### D1. Ubicación en el módulo existente

`GetPlanVigenteUseCase`, su mapper y `PlanVigenteResult` viven en `src/modules/planes/application/`; el endpoint en `presentation/`; `ConsultaPlanesValidator` en `domain/services/`; `PlanVigenteParamsDto` en `presentation/dto/`. Reutilizan `PlanesModule`, creado por `register-plan`.

Alternativa descartada: un módulo `consultas-planes` separado. El agregado es el mismo, el borde de persistencia ya existe y un módulo nuevo solo duplicaría la composición.

### D2. Ruta y contrato

`GET /api/planes/vigente/:alumnoId` con el permiso `plan:consultar`. El parámetro se valida con `@Type(() => Number)`, `@IsInt` y `@Min(1)`, con mensajes en español. La ruta literal `vigente` no colisiona con un futuro `GET /api/planes/:planId`, porque tienen distinta cantidad de segmentos.

### D3. Fecha actual en Argentina

`fechaHoyArgentina(ahora = new Date()): string` vive en `common/application/tiempo/` y devuelve `YYYY-MM-DD` con `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })`. El parámetro opcional permite probarla con un instante fijo.

Alternativa descartada: `current_date` en SQL. Depende de la zona horaria del servidor de base y de la sesión, no de la regla del dominio.

### D4. Lectura del plan vigente

`IPlanRepository.findVigenteByAlumno(alumnoId: number, hoy: string): Promise<Plan | null>` se implementa con `EntityRepository.findOne`:

- filtro `{ alumno: alumnoId, fechaDesde: { $lte: hoy }, fechaHasta: { $gte: hoy } }`;
- populate `['alumno', 'profesor', 'objetivo', 'movilidad.ejercicio', 'core.ejercicio', 'diasPlan.ejercicios.ejercicio', 'prescripcionesSemanales']`;
- el filtro global `bajaLogica` ya excluye `deletedAt`; no se desactiva.

El mapper ordena `diasPlan` por `orden`, cada bloque por `orden` y las prescripciones por `nroSemana`, sin depender del orden que devuelva la colección.

### D5. Autorización

`GetPlanVigenteUseCase.execute(alumnoId, usuarioId)`:

1. `resolveActor.resolve(usuarioId)` → perfil activo de alumno o profesor; si no hay, `403` (`ALUMNO_ACTIVO_REQUERIDO`).
2. `findAlumnoById.execute(alumnoId)` → si no existe, `404 ALUMNO_NO_ENCONTRADO`; si está inactivo, `403 ALUMNO_NO_ACTIVO`.
3. `validator.asegurarPuedeConsultar(actor, alumno)`:
   - `alumno`: `actor.id === alumno.id`, si no `403 ALUMNO_AJENO`;
   - `profesor`: `alumno.profesorAsignado?.id === actor.id`, si no `403 ALUMNO_NO_ASIGNADO`.
4. `planRepository.findVigenteByAlumno(alumnoId, fechaHoyArgentina())` → si no hay, `404 PLAN_VIGENTE_NO_ENCONTRADO`.
5. Mapper y fotos.

Se autoriza antes de leer el plan para no revelar la existencia de un plan ajeno. `RN-28` queda cubierto porque el alumno sin profesor asignado resuelve su propio perfil y consulta su plan.

### D6. Respuesta y fotos

`PlanVigenteResult`:

```ts
type PlanVigenteResult = {
  id: number;
  numeroPlan: number;
  fechaDesde: string;
  fechaHasta: string;
  fechaRegistro: string;
  comentario: string | null;
  alumno: { id: number; nombre: string };
  profesorId: number;
  objetivo: { id: number; nombre: string };
  movilidad: EjercicioDelPlanResult[];
  core: EjercicioDelPlanResult[];
  dias: { orden: number; ejercicios: EjercicioDelPlanResult[] }[];
  prescripcionesSemanales: {
    nroSemana: number;
    series: number;
    cantidadObjetivo: number;
    rir: number | null;
    segundosDeDescanso: number | null;
  }[];
};
```

`EjercicioDelPlanResult` es `{ ejercicioId, nombre, orden, foto }`. El mapper firma cada foto con `ResolveFotoUrl` en paralelo. `profesorId` es el autor del plan y se expone como dato informativo.

### D7. Errores

`ErrorSemantico` con las categorías existentes: `no_encontrado` → 404, `prohibido` → 403. Códigos estables: `ALUMNO_NO_ENCONTRADO`, `ALUMNO_NO_ACTIVO`, `PROFESOR_NO_ACTIVO`, `ALUMNO_AJENO`, `ALUMNO_NO_ASIGNADO`, `PLAN_VIGENTE_NO_ENCONTRADO`. La sesión ausente o inválida la resuelve el guard global con `401`; el permiso faltante, con `403 SIN_PERMISO`.

### D8. Permisos y seed

`plan:consultar` se agrega a `ROLES_INICIALES` para `Profesor` y para `Alumno`, y la reconciliación de `register-plan` completa los roles ya persistidos con la unión de permisos. Se usa un permiso del catálogo por consistencia con `entrenamiento:consultar`; la pertenencia se verifica igual en el caso de uso, así que el permiso no alcanza por sí solo.

Alternativa descartada: autorizar solo por rol y pertenencia sin permiso. El catálogo ya declara `plan:consultar` y el resto de las lecturas protegidas usan permisos.

### D9. Pruebas

- **Unidad**: `fechaHoyArgentina` con un instante fijo cerca de medianoche; `ConsultaPlanesValidator` con alumno titular, alumno ajeno, profesor asignado y profesor no asignado; `GetPlanVigenteUseCase` con dobles de puertos para perfil inactivo, alumno inexistente o inactivo, ausencia de plan, orden y fotos.
- **Integración con PostgreSQL**: el lector devuelve el plan cuyos extremos incluyen hoy, excluye finalizados, futuros, dados de baja y de otro alumno; el mapper y `ResolveFotoUrl` devuelven la URL firmada y `null`.
- **HTTP con NestJS**: `200` para alumno titular y profesor asignado; `403` para alumno ajeno, profesor no asignado, perfil inactivo y falta de permiso; `401` sin sesión; `404` sin plan vigente.
- **Manual**: la selección visual del alumno y la foto en la interfaz quedan para la integración del frontend.

## Risks / Trade-offs

- [La fecha actual depende de la zona horaria] → el helper fija `America/Argentina/Buenos_Aires` y se prueba con un instante cercano a la medianoche.
- [Fotos en serie] → se firman en paralelo; la cantidad de ejercicios de un plan es acotada.
- [Dependencia con `register-plan`] → el módulo, el listado de alumnos asignados y la reconciliación nacen allí. `consult-plan` se implementa después o incorpora esos elementos si se adelanta.

## Migration Plan

Sin migración. Se apoya en el esquema y en la restricción de exclusión de `register-plan`.

## Open Questions

Ninguna que cambie las specs, el enfoque o las tareas.

## Deuda técnica

- El listado de planes resuelve los ids paginados y luego recarga las entidades con relaciones; evaluar una lectura de un paso o una proyección.
- Los conteos de semanas y días del listado usan SQL crudo; evaluar una proyección tipada.
- `PlanVigenteParamsDto` repite la forma de `ListPlanesDto`; unificar cuando se toque.
