# Design

## Context

FullContext acordó que el formulario del frontend conserva el entrenamiento en curso. El backend recibe el resultado al finalizar y guarda únicamente entrenamientos completos. La PR #20 aporta `GET /api/planes/vigente/:alumnoId` y contiene la PR #19, que exporta la búsqueda de ejercicios por lote. Las HU 9 y 10 ya leen las tablas donde se guardará el agregado.

La §5.2 de `docs/agreements/arquitectura.md` describe día y semana como asociaciones y un entrenamiento en curso por alumno. La HU 8 y el cambio `remove-entrenamiento-week-day` vigente colocan día y semana en la guía y establecen que se persiste solo el vínculo con el plan. Con el flujo de FullContext, el borrador existe en el frontend y la base recibe el agregado finalizado. Queda identificada la discrepancia de la guía de arquitectura.

## Goals / Non-Goals

- Un único comando autenticado de registro, una frontera transaccional para el agregado y reutilización de los casos de uso de los módulos dueños de los datos.
- Las lecturas siguen usando sus contratos actuales. El backend puede registrar un entrenamiento con ejercicios de cualquier día, con ejercicios del catálogo o con una combinación.

## Decisions

### Contrato HTTP

`POST /api/entrenamientos` usa `ActorActual` para el identificador de Usuario y `RequierePermiso(ENTRENAMIENTO_CREAR)` en el método. El guard prioriza el permiso del método sobre el permiso de consulta del controller. El DTO usa la validación global de forma y tipos, con validación anidada para ejercicios y series. Los límites e invariantes se aplican también en dominio.

Solicitud:

```json
{
  "ejercicios": [
    { "ejercicioId": 42, "series": [{ "cantidad": 10, "peso": 20 }, { "cantidad": 8 }] }
  ],
  "comentario": "Última serie con menos repeticiones."
}
```

Respuesta `201`:

```json
{
  "id": 105,
  "fecha": "2026-12-06T21:15:00.000Z",
  "plan": { "id": 18, "numeroPlan": 3 }
}
```

| Estado | Condición |
| --- | --- |
| `400` | Forma incorrecta, datos no declarados, ejercicios duplicados, serie inválida o entrenamiento incompleto. |
| `401` | Sesión ausente o inválida. |
| `403` | Permiso ausente o sesión sin perfil de alumno activo. |
| `404 EJERCICIO_NO_ENCONTRADO` | Algún ejercicio solicitado no está disponible. |
| `409 PLAN_VIGENTE_NO_ENCONTRADO` | El alumno carece de plan vigente al finalizar. |

### Resolución de titular, fecha y plan

`CreateEntrenamientoUseCase` resuelve el perfil mediante `FindAlumnoActivoByUsuarioIdUseCase`. En dominio, `Alumno.puedeRegistrarEntrenamiento()` consulta el estado activo del alumno. El filtro de baja lógica pertenece a la consulta de persistencia. La ausencia de profesor no impide entrenar. La sesión y el permiso se verifican en el guard existente.

La factory de Entrenamiento captura un solo instante del servidor por registro y deriva el día en Argentina con `fechaHoyArgentina`. El caso de uso usa ese día para buscar el plan vigente y toma la fecha del agregado creado para la auditoría. `PlanesModule` exporta `GetPlanVigenteUseCase`. Su método `findVigente` comparte la búsqueda por alumno y fecha que usa la consulta HTTP y devuelve la referencia al plan. El registro resuelve el titular desde la sesión y solicita esa referencia. La consulta HTTP autoriza la lectura, solicita los bloques y las prescripciones y resuelve las fotos para armar el detalle.

La factory de dominio compone `Entrenamiento` con el titular, el plan de ese titular vigente a la fecha y el instante asignado. La falta de plan se expresa como rechazo de dominio y se traduce a conflicto en el contrato de registro. La vigencia reaprovecha el comportamiento de `Plan`. `FindEjerciciosByIdsUseCase` resuelve una sola vez los identificadores del catálogo y permite detectar los faltantes.

### Invariantes, escritura y auditoría

La factory usa el validador de dominio para verificar unicidad de ejercicios y completitud antes de armar el agregado finalizado. `Serie` garantiza cantidad entera positiva y peso finito, no negativo u omitido. El caso de uso asigna la auditoría del Usuario autenticado a `Entrenamiento`, `EjercicioRealizado` y `Serie` antes de escribir. El repositorio de Entrenamiento se amplía con una operación de guardado transaccional del agregado completo. La restricción única existente de ejercicio por entrenamiento conserva una segunda garantía en PostgreSQL.

Se considera un borrador persistido con operaciones por cada edición y se descarta por el flujo acordado. Se considera validar únicamente con el DTO y se descarta porque las invariantes deben sostenerse también cuando el agregado se construye por fuera de HTTP.

### Lecturas para el formulario

El frontend resuelve el titular con `GET /api/alumnos/me`. Con el plan vigente selecciona el día por su orden y la prescripción por número de semana. Movilidad y core son comunes, y fuerza corresponde al día elegido. Para incorporar ejercicios reutiliza `GET /api/ejercicios` y consulta `GET /api/entrenamientos/ultima-carga/:ejercicioId` con cada selección. El respaldo de fotos es el de las lecturas existentes. Tras el `201`, historial y última carga pueden consultarse con los datos recién guardados.

## Risks / Trade-offs

- Un cambio de día en Argentina durante el envío podría cruzar los límites de vigencia. El registro usa el mismo instante para calcular el día y asignar la fecha guardada. Se comprueba con una prueba de borde de medianoche.
- El registro reutiliza la consulta de vigencia con `populateDetalle()`, que carga también las relaciones básicas del plan. Una consulta específica que seleccione solo los datos necesarios para asociar el plan al entrenamiento queda como deuda técnica.
- Un error a mitad de la escritura no puede dejar un entrenamiento visible incompleto. Se comprueba con PostgreSQL real y se conserva el índice único de ejercicio por entrenamiento.
- La tabla actual representa cantidad como `integer` y peso como `numeric(6,2)`. El repositorio comprueba el rango y la precisión de esas columnas antes de escribir para evitar desbordes y redondeos silenciosos. La API devuelve `400` si un dato no se puede representar. El VO aplica las reglas de cantidad y peso del dominio.
- En el flujo acordado, el formulario bloquea el doble envío mientras espera la respuesta. El contrato no define deduplicación de dos solicitudes distintas ni una clave de idempotencia. Ante una respuesta perdida, un reenvío puede crear otro entrenamiento válido.

## Migration Plan

La escritura usa el esquema y las restricciones vigentes de `Entrenamiento`, `EjercicioRealizado` y `Serie`. La reversión del código retira la operación de alta y conserva los entrenamientos ya registrados y consultables.

El permiso `entrenamiento:crear` existe en el catálogo de identidad y se asigna mediante el flujo vigente de administración de permisos de rol. En una instalación con las asignaciones iniciales del seed, el rol `Alumno` requiere esa asignación. La experiencia completa también requiere `plan:consultar`, `ejercicio:consultar` y `entrenamiento:consultar` para las lecturas correspondientes.

## Estrategia de pruebas

- Dominio primero. Probar elegibilidad, asociación y vigencia, unicidad, completitud y validación de `Serie`, con los tags de las RN que correspondan.
- Probar el endpoint con autenticación, permiso, contrato JSON y HTTP, usando integración con PostgreSQL real. Comprobar atomicidad y visibilidad en historial, detalle y última carga.
- Probar en aplicación el instante único, la resolución del plan y catálogo y la propagación del actor, donde los tests de dominio y HTTP no cubran esa orquestación de forma directa.
