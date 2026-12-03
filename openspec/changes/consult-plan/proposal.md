# Proposal

## Why

HU 3 permite que el alumno y su profesor consulten el plan que abarca la fecha actual. El agregado `Plan` y su esquema existen, y `register-plan` (HU 1) crea planes, pero hoy no hay ninguna lectura: el alumno no puede ver su plan vigente, el profesor no puede usarlo como origen de una copia y HU 4/HU 5 no tienen una base de lectura. Sin esta operación, el criterio de HU 1 «copiar un plan anterior» tampoco puede completarse desde el cliente.

## What Changes

- **Consulta del plan vigente**: `GET /api/planes/vigente/:alumnoId` devuelve el plan no dado de baja que abarca la fecha actual en Argentina, con número, objetivo, fechas de inicio, fin y registro, comentario, bloques de movilidad y core, un bloque de fuerza por día con sus ejercicios en orden, las prescripciones semanales y la foto firmada de cada ejercicio. Sin plan vigente, responde `404`.
- **Autorización**: la ruta exige sesión y el permiso `plan:consultar`. El `Alumno` solo consulta el plan propio, incluso sin profesor asignado; el `Profesor` solo consulta a un alumno activo que tenga asignado. Un perfil inactivo o ajeno responde `403`.
- **Selección del alumno**: el profesor elige primero entre sus alumnos asignados con `GET /api/alumnos/asignados`, que ya entrega `register-plan`. Este cambio lo reutiliza y no lo reimplementa.
- **Seed**: los roles `Profesor` y `Alumno` reciben `plan:consultar`, reconciliando los roles ya persistidos sin quitar permisos existentes.
- **Fotos**: se reutiliza `ResolveFotoUrl` para firmar la foto vigente de cada ejercicio.

## Capabilities

### New Capabilities

- `planes`: consulta del plan vigente de un alumno por el alumno titular o su profesor asignado.

### Modified Capabilities

Ninguna. La asignación de `plan:consultar` a los roles es un dato de la carga inicial; el contrato de `identidad-usuario` no cambia.

## Impact

- **Módulos afectados**:
  - `planes`: suma al módulo de `register-plan` el endpoint de lectura, `GetPlanVigenteUseCase`, `IPlanRepository.findVigenteByAlumno`, el mapper, el resultado, `ConsultaPlanesValidator` y `PlanVigenteParamsDto`.
  - `common`: helper de fecha actual en `America/Argentina/Buenos_Aires`.
  - `auth`: `ROLES_INICIALES` y reconciliación de permisos.
  - `app.module.ts`: sin cambios si `PlanesModule` ya está registrado por `register-plan`.
- **Base de datos**: sin migración. La lectura usa el esquema existente.
- **API**: una ruta nueva de lectura.
- **Pruebas**: unidad del caso de uso y del validador; integración con PostgreSQL para el plan vigente inclusivo, la exclusión de bajas y ajenos, y las fotos; pruebas HTTP con NestJS para `401`, `403`, `404`, alumno titular, profesor asignado y alumno ajeno.
- **Fuera de alcance**:
  - Historial de planes (HU 4) y planes futuros (HU 5).
  - Modificar o eliminar planes (HU 6).
  - Copia en el servidor: el cliente consulta el plan y envía el alta de `register-plan`.
  - Registrar entrenamientos (HU 8 en adelante).

## Supuestos y decisiones abiertas

- **Dependencia con `register-plan`**: `PlanesModule`, `GET /api/alumnos/asignados` y la reconciliación de roles nacen en `register-plan` (HU 1). `consult-plan` los reutiliza. Si se implementa antes, incorpora la reconciliación y declara el módulo, pero no duplica la búsqueda de alumnos asignados.
- **Fecha actual**: se calcula en `America/Argentina/Buenos_Aires` y se compara contra las columnas `date` inclusivas.
- **Plan vigente único**: RN-09 y la restricción de exclusión de `register-plan` garantizan a lo sumo un plan vigente por alumno. No hay desempate.
- **RN-13 en la copia asistida por el cliente**: el servidor no puede verificar que el origen de una copia lo haya creado el mismo profesor, porque solo recibe el alta nueva. La lectura expone `profesorId` para que el cliente filtre; la restricción no es imponible en el servidor sin un endpoint de copia.

## Trazabilidad

HU 3. Reglas: RN-28, RN-34 y RN-35. RN-09 y RN-39 ya están cubiertas por la persistencia y la lectura de ejercicios de `register-plan`.
