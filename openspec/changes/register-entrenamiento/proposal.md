# Proposal

## Why

El alumno puede consultar su plan y sus entrenamientos anteriores. La HU 8 incorpora el registro de lo que hizo en el gimnasio para que pueda consultarlo después y usarlo como referencia.

## What Changes

- Agregar `POST /api/entrenamientos` para que un alumno activo finalice su entrenamiento con los ejercicios, series y comentario opcional. El backend asigna la fecha y el plan vigente del alumno al finalizar (RN-16, RN-17, RN-18 y RN-34).
- Validar el entrenamiento completo en dominio antes de guardar. Se admite cualquier ejercicio disponible en el catálogo, cada ejercicio aparece una vez y todos tienen al menos una serie válida (RN-16, RN-21, RN-22 y RN-23).
- Reutilizar las lecturas de perfil propio, plan vigente, catálogo y última carga para armar y corregir el entrenamiento en el frontend antes de enviarlo. Día y semana de guía se mantienen en el formulario (HU 8, HU 10 y RN-16).

## Capabilities

### New Capabilities

- `entrenamientos`: agrega requisitos de registro a la ruta de capacidad que ya usan los cambios de historial y de asociación al plan, cuyos deltas todavía están en `openspec/changes/`.

### Modified Capabilities

## Impact

- `Entrenamientos` incorpora la escritura del agregado, un caso de uso y el contrato HTTP con Swagger. Usa las capacidades de `Alumnos`, `Planes`, `Ejercicios` y el permiso existente `entrenamiento:crear`.
- La guía usa la consulta de plan vigente de la PR #20, que incluye el alta y las lecturas de apoyo de la PR #19. Las consultas de catálogo, historial, detalle y última carga ya están en `develop`.

## Fuera de alcance

- Persistencia o recuperación de borradores en el backend, edición posterior al cierre y cambios a los contratos de lectura existentes, incluida la unidad en el detalle de Planes.
- Implementación de interfaz y navegación, que se planifica en el frontend.
