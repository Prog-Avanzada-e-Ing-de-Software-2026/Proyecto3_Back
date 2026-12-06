# Proposal

## Why

HU 1 es la primera operación del agregado `Plan`: un profesor registra la planificación de un alumno con sus bloques, días y progresión semanal. El modelo persistido y el esquema ya existen, pero no hay caso de uso, puerto, endpoint ni validación de las reglas RN-01 a RN-07 y RN-09 a RN-12. Sin esta operación el resto del flujo de planes y entrenamientos no tiene origen.

La historia exige además dos lecturas de apoyo que hoy no existen: buscar alumnos activos asignados al profesor y listar los objetivos de plan vigentes. La primera permite elegir el destinatario; la segunda, elegir el objetivo exigido por RN-01. Ambas se entregan con el mismo cambio porque sin ellas el alta no puede completarse desde el cliente.

## What Changes

- **Alta de plan**: `POST /api/planes` recibe fecha de inicio, cantidad de semanas (4 a 12), objetivo, alumno, bloques de movilidad y core, entre 1 y 5 días con su bloque de fuerza, una prescripción semanal por semana y un comentario opcional. El sistema calcula la fecha de fin, asigna el número de plan y devuelve el plan registrado.
- **Invariantes del agregado**: `Plan` valida bloques no vacíos, cantidad de días y semanas, un ejercicio no repetido dentro del mismo día considerando movilidad, core y fuerza, y exactamente una prescripción por cada semana, numerada de 1 a N.
- **Numeración y solapamiento**: el número de plan se asigna de forma sucesiva por alumno y las fechas no pueden solaparse con otro plan vigente del mismo alumno, incluso bajo altas concurrentes. Se agrega una restricción de exclusión en PostgreSQL y un índice único parcial como garantía de última instancia.
- **Persistencia**: se agrega `Plan.comentario` y la migración correspondiente. El alta guarda el agregado completo en una sola transacción.
- **Copia de plan**: es un flujo del cliente sobre la lectura de plan de HU 3. El front consulta el plan, precarga el formulario, el profesor lo edita y envía el alta normal. Este cambio no expone un endpoint de copia ni lógica de copia en el servidor.
- **Selección de alumnos**: `GET /api/alumnos/asignados` busca por nombre, con coincidencia parcial sin distinguir mayúsculas ni acentos, entre los alumnos activos asignados al profesor autenticado.
- **Selección de objetivos**: `GET /api/objetivos-plan` lista los objetivos vigentes para elegirlos en el alta.
- **Autorización**: el rol `Profesor` recibe los permisos `plan:crear`, `alumno:consultar`, `ejercicio:consultar` y `objetivo-plan:consultar`. El caso de uso exige además un perfil de profesor activo y que el alumno esté asignado a él, de modo que el permiso no alcance por sí solo. `plan:consultar` corresponde a la lectura de plan de HU 3.
- **Fotos de ejercicios**: las respuestas del plan incluyen el enlace temporal de la foto vigente del ejercicio cuando exista (RN-39), reutilizando el contrato de almacenamiento ya instalado.

## Capabilities

### New Capabilities

- `planes`: alta de un plan de entrenamiento para un alumno.
- `alumnos`: consulta de los alumnos activos asignados al profesor autenticado, con búsqueda parcial por nombre.
- `objetivos-plan`: consulta de los objetivos de plan vigentes para seleccionarlos en el alta.

### Modified Capabilities

Ninguna. La asignación de permisos al rol `Profesor` es un dato de la carga inicial y no cambia el contrato de `identidad-usuario`: el requisito vigente ya declara que ese rol incluye el permiso de armar planes.

## Impact

- **Módulos afectados**:
  - `planes`: nuevo módulo NestJS con controller, caso de uso de alta, puerto de persistencia, adaptador MikroORM, mappers, resultados, DTO y Swagger.
  - `alumnos`: suma la lectura paginada de alumnos asignados; reutiliza `FindAlumnoByIdUseCase` y `FindAlumnoActivoByUsuarioIdUseCase` ya existentes.
  - `profesores`: reutiliza `FindProfesorActivoByUsuarioIdUseCase` ya existente.
  - `catalogo/objetivos-plan`: nuevo submódulo de lectura; `catalogo/ejercicios` suma la lectura por identificadores que necesita el alta. `CatalogoModule` los expone.
  - `auth`: catálogo de roles inicial y asignación de permisos al rol `Profesor`.
  - `app.module.ts`: registro de `PlanesModule`; `AlumnosModule` ya está registrado.
- **Base de datos**: migración para `plan.comentario`, índice único parcial de numeración por alumno y restricción de exclusión de fechas por alumno. No se editan migraciones aplicadas.
- **API**: dos rutas nuevas de lectura de apoyo y una de alta. Todas usan el contrato de error y la sesión vigentes.
- **Pruebas**: unidades del agregado, del caso de uso y de los mappers; integración con PostgreSQL 18 para numeración, solapamiento, concurrencia, persistencia y auditoría; e2e para permisos, DTO, respuestas y fotos. Cada regla implementada lleva su tag `[RN-nn]`.
- **Fuera de alcance**:
  - Modificar y eliminar planes (HU 6 y RN-12, RN-14, RN-15): solo se implementa el alta.
  - Consultar el plan vigente y el historial de planes (HU 3, HU 4 y HU 5). La copia depende de la lectura de HU 3.
  - Registrar entrenamientos y todo el agregado `Entrenamiento` (HU 8 en adelante).
  - CRUD de objetivos, ejercicios, categorías, materiales y unidades (HU 26 a HU 29).
  - Copia en el servidor: el cliente consulta el plan con HU 3 y envía el alta editable.
  - Edición de fotos y carga de archivos.
  - Cambios de alcance en `AGENTS.md` o en la documentación de dominio.

## Supuestos y decisiones abiertas

- **DW-10 (descanso en la prescripción semanal)**: el criterio de aceptación de HU 1 exige una prescripción semanal con `series`, `cantidad objetivo`, `RIR` y `segundos de descanso`, y `Analisis de dominio.md` ya incluye el descanso en el VO. El alta exige los cuatro datos; la nulabilidad histórica del VO y de la columna no se modifica en este cambio, porque hacerla obligatoria en la base es una decisión de esquema que DW-10 no pide y que excede la historia.
- **Duración inclusiva**: una duración de `N` semanas abarca desde `fechaDesde` hasta `fechaDesde + (N * 7 - 1)` días, ambos inclusive. Es la convención ya usada por el seed de planes y la que permite que dos planes consecutivos no se solapen.
- **Orden de ejercicios y días**: el orden se toma de la posición en los arreglos del DTO (1-based). No se acepta un `orden` explícito que pueda duplicarse o contradecir la posición.
- **Origen de copia**: no se decide en este cambio. El cliente usa la lectura de plan de HU 3; si esa lectura solo expone el plan vigente, la copia de un plan finalizado queda para cuando HU 3 o una lectura de detalle la cubran.
- **Búsqueda por nombre**: se ejecuta al recibir la solicitud; el disparo con `Enter` pertenece al cliente y se verifica en el caso manual de sistema.

## Trazabilidad

HU 1. Reglas: RN-01, RN-02, RN-03, RN-04, RN-05, RN-06, RN-07, RN-09, RN-10, RN-11 y RN-39.
