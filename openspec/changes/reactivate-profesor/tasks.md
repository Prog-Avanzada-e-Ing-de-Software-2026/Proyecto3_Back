# Tasks

## 1. Transición y persistencia

- [ ] 1.1 Preparar la reactivación del Profesor y su Usuario existente usando los puertos vigentes y el actor autenticado (HU 31, Reactivación conjunta de Profesor y Usuario). Verificación posterior de transición, baja lógica y auditoría.
- [ ] 1.2 Guardar el perfil y su Usuario en una sola transacción desde el repositorio de Profesor (HU 31, Reactivación conjunta de Profesor y Usuario). Verificación posterior de rollback, concurrencia y ausencia de cambios en alumnos.

## 2. Permiso y API

- [ ] 2.1 Dar de alta `profesor:reactivar` en el catálogo inicial y asignarlo a Administrador de forma aditiva (HU 31, Permiso para reactivar Profesor). Verificación posterior del seed y de la autorización efectiva.
- [ ] 2.2 Exponer el comando y documentar sus respuestas en OpenAPI (HU 31, ambos requisitos). Verificación posterior de confirmación, credenciales existentes, `401`, `403`, `404` y `409`.
