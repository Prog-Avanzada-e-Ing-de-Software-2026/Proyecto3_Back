# Proposal

## Why

El alumno necesita consultar su historial y recuperar las series de la última vez que realizó un ejercicio. La sesión identifica al Usuario, y el frontend necesita conocer el identificador de su perfil de Alumno para abrir el historial.

## What Changes

- Exponer el perfil propio del alumno activo con sus datos y un resumen del profesor asignado (HU 9, RN-28, RN-34).
- Exponer el listado paginado y el detalle de entrenamientos para el Alumno titular o el Profesor asignado (HU 9). Se aplica el permiso `entrenamiento:consultar` y se rechaza con `403` una consulta sobre recursos de otro alumno (RN-35).
- Exponer la fecha y series de la última ejecución propia de un ejercicio del catálogo, con una respuesta explícita para la ausencia de registros (HU 10).
- Presentar en el detalle la foto vigente del ejercicio y reutilizar la resolución de fotos del catálogo (HU 9, RN-39).

## Capabilities

### New Capabilities

- `entrenamientos` — consulta del historial, detalle y última carga del alumno. Se usa el mismo path empleado por el cambio activo sobre asociación de semanas y días.

### Modified Capabilities

- `identidad-usuario` — consulta del perfil propio de un Alumno activo.

## Impact

Afecta a Alumnos, Entrenamientos y componentes comunes de paginación con fechas y almacenamiento. Catálogo aporta la búsqueda existente y consume el colaborador de firma de fotos. La integración usa `add-ejercicio-search` incorporado en `develop`. Se reutilizan el guard de sesión y el permiso del catálogo. El modelo persistido ya contiene los datos de estas lecturas.

## Fuera de alcance

- Listado para seleccionar alumnos asignados (HU 22). El profesor puede consultar por un identificador de Alumno conocido.
- Registro de entrenamientos (HU 8), estadísticas y cambios de estado.
- Alta o modificación de perfiles, escritura de fotos y cambios a los valores iniciales del seed.
