# Proposal

## Why

La HU 21 requiere que un administrador pueda dar de baja a un Profesor sin interrumpir el entrenamiento de sus alumnos. La baja debe impedirle acceder al sistema y dejar a sus alumnos sin profesor asignado, sin perder el historial.

## What Changes

- Exponer únicamente `DELETE /api/profesores/:id`, con respuesta `204` sin cuerpo. El cliente confirma antes de enviarlo y comunica el éxito al recibir la respuesta. Reutilizar el permiso efectivo `profesor:eliminar` sin modificar el catálogo, el seed ni los roles. (HU 21)
- Dar de baja al Profesor y a su Usuario, y desasignar a todos sus alumnos en una sola transacción. Los alumnos activos conservan la posibilidad de consultar su propio plan y entrenar; se preservan los planes, entrenamientos y su autoría. (HU 21; RN-27, RN-28, RN-34, RN-35)
- Distinguir los profesores activos mediante su estado `activo`, sin aplicar al perfil el filtro global de baja lógica. La cuenta sigue sujeta al filtro y a los mecanismos de acceso existentes. (HU 21; RN-34, RN-35)

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: incorpora la baja administrativa del Profesor, su autorización y sus efectos sobre la cuenta y las asignaciones.

## Impact

- **API:** un endpoint en el módulo de profesores, documentado en Swagger y sujeto al contrato HTTP de errores existente.
- **Aplicación y persistencia:** un caso de uso, un servicio de dominio y una escritura específica del repositorio de Profesor sobre perfil, cuenta y alumnos afectados. El seed de alumnos comparte el bloqueo de Profesor; no requiere cambios de esquema.
- **Configuración ORM:** excluir a Profesor del filtro global sin alterar la exclusión ya aplicada a Alumno ni el tratamiento de Usuario.

## Fuera de alcance

- La implementación del diálogo en frontend y el conteo en la confirmación. El conteo sigue siendo un criterio de la HU 21, aplazado por decisión de alcance; este cambio no completa ese criterio ni expone una consulta previa de impacto.
- Cambios al catálogo, al seed o a las asignaciones de permisos; la nómina administrativa (HU 25); la reasignación (HU 23) y la reactivación.
- Refactors de autenticación, cambios de autorización de planes o entrenamientos y modificaciones de la baja de Alumno.
