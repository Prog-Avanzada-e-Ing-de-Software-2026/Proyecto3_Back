# Design

## Context

El alta de Profesor (HU 17) crea un Usuario en memoria con Auth y persiste el par desde el repositorio de Profesor. Alumno ya admite un profesor nullable y conserva el documento de los perfiles dados de baja. El listado vigente de Profesores ya admite `nombre` y `estado=activo`. La baja de Profesor bloquea su fila antes de leer y desasignar alumnos.

## Goals / Non-Goals

**Goals:** reutilizar los límites de HU 17; preservar el contrato de identidad y la integridad del par Alumno–Usuario; mantener la asignación compatible con la baja concurrente.

**Non-Goals:** abstraer el alta de personas, hacer no nullable la relación, cambiar la baja, agregar un selector nuevo o imponer E.164 a teléfonos locales.

## Decisions

1. **Presentación y permisos.** Agregar el POST en `AlumnosController`, con `CreateAlumnoDto`, Swagger, permiso `alumno:crear` y actor tomado de la sesión. Mantener el contrato global de errores; rechazar números de profesor enviados como texto. Como criterio propuesto de formato para HU 16, admitir de 7 a 15 dígitos efectivos con separadores de presentación (espacio, guion y paréntesis), y `+` opcional al inicio; no verificar existencia ni cambiar HU 17. Las observaciones admiten `null` como ausencia. Reutilizar el listado de Profesores; el seed declara ambos permisos en el catálogo pero no en Administrador: agregar ahí `alumno:crear` y `profesor:consultar` mediante su reconciliación aditiva, sin tocar otros roles ni quitar asignaciones manuales. Se descarta duplicar el listado o relajar su guarda. El permiso de consulta mantiene el alcance de su API existente, incluido su filtro de baja.
2. **Aplicación y dominio.** `CreateAlumnoUseCase` coordina la disponibilidad histórica del documento en el puerto de Alumno, pide una lectura por ID incluyendo bajas al módulo Profesores y usa `CreateUsuarioUseCase` con el rol Alumno y el DNI normalizado. No importa un repositorio de otro agregado ni guarda el Usuario por separado. Alumno aplica la invariante de asignación y el caso de uso conserva la prevalidación del Profesor (`asegurarPuedeRecibirAlumnos`) antes de preparar la cuenta; después captura la instantánea `{ id, activo }` que sustentó esa decisión. La asignación y su regla pertenecen al dominio y el adaptador no las vuelve a ejecutar. No se hace obligatoria la relación fuera de este comando. El caso de uso comparte el instante de alta y el actor con el Usuario; no escribe el Profesor.
3. **Transacción y restricciones.** La implementación del puerto `IAlumnoRepository` guarda Usuario y Alumno en una unidad de trabajo aislada siguiendo el alta de Profesor. Antes de escribir, carga el Profesor incluyendo bajas desde el contexto transaccional fresco, adquiere `PESSIMISTIC_WRITE` sobre esa fila primero y compara identidad y actividad con la instantánea que el caso de uso capturó; si no coinciden devuelve un resultado explícito (`profesor_no_encontrado` o `profesor_estado_modificado`) sin escribir, que el caso de uso traduce a `404`/`409`. El adaptador solo reatacha la referencia vigente del mismo Profesor y del rol al contexto transaccional; no ejecuta `asignarProfesor()` ni otro comportamiento de dominio. La baja puede detectar un cambio en su conjunto de alumnos y reintentar según su contrato; una baja confirmada no deja alumnos asignados. Se descarta confiar en la lectura previa o reescribir la baja. Traducir `alumno_numero_documento_unique` y `usuario_email_unique` al salir de la transacción para abarcar el flush y el commit; propagar los fallos técnicos desconocidos al manejo global.
4. **Pruebas.** Aplicar RED → GREEN. Verificar la regla de asignación en dominio, las decisiones de orquestación en aplicación y el contrato HTTP, la auditoría y las garantías concurrentes en integración con PostgreSQL real. Identificar las reglas en los nombres de los tests y no duplicar cobertura entre capas. Probar que la reconciliación preserva los permisos preexistentes.

## Risks / Trade-offs

- La baja y el alta pueden verse mutuamente afectadas por la adquisición del bloqueo. Mantener el mismo orden y verificar ambos órdenes de confirmación con PostgreSQL real.
- Las prevalidaciones ofrecen errores claros, pero no sustituyen las restricciones únicas frente a altas concurrentes.
- La garantía frente a la baja concurrente depende de comparar solo identidad y actividad bajo el bloqueo. Ampliar la comparación a otros atributos exigiría un resultado distinto, no reutilizar `PROFESOR_INACTIVO`.
- La comprobación del teléfono valida sintaxis, no que el número esté asignado o pueda recibir llamadas.

## Migration Plan

Afecta a Alumnos, Profesores, Auth y al seed de identidad. Las entidades Alumno, Profesor y Usuario conservan su esquema; no se prevén migraciones ni dependencias nuevas. La habilitación en instalaciones existentes usa la reconciliación del catálogo de identidad. Revertir el código no elimina altas válidas ni quita permisos ya reconciliados: revisar esos permisos de forma separada con el procedimiento de administración existente.
