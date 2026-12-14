# Tasks

## 1. Edición

- [ ] 1.1 Consolidar alta y edición en `IProfesorRepository`, usar el sufijo `Input` en los tipos de entrada tocados y reutilizar validaciones de documento y email (HU 19, Solicitud de edición de Profesor y Unicidad al editar Profesor). Verificación posterior de invariantes, valores propios y duplicados.
- [ ] 1.2 Conservar la edición con auditoría y cambio de email en una transacción (HU 19, Actualización atómica del email del Profesor). Verificación posterior de nuevo email de acceso, conflicto concurrente y reversión completa.
- [ ] 1.3 Exponer y documentar el comando `PUT` con `profesor:editar`; retirar la búsqueda provisional de esta historia (HU 19, Solicitud de edición de Profesor). Verificación posterior de confirmación, fecha omitida, autorización por permiso, entrada inválida, Profesor inexistente y edición de un perfil dado de baja.
