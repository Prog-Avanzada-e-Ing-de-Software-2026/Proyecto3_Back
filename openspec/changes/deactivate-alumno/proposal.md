# Proposal

## Why

La HU 20 necesita que un administrador pueda dar de baja a un alumno sin perder sus planes ni entrenamientos. Dar de baja solo el perfil no cumple la RN-34: el acceso actual depende de la baja lógica del Usuario vinculado.

## What Changes

- Exponer `DELETE /api/alumnos/:id` para confirmar la baja desde el cliente. El backend responde `204` sin cuerpo; el cliente pide confirmación antes de enviar la solicitud y comunica el éxito al recibirla. (HU 20)
- Requerir el permiso efectivo `alumno:eliminar`, ya catalogado, sin cambiar el catálogo ni las asignaciones de roles. (HU 20)
- Dar de baja lógica al Alumno y a su Usuario vinculado como una sola operación auditada, sin cambiar cómo se verifica el acceso. La baja bloquea tanto el inicio de sesión como el uso de una sesión emitida previamente. (HU 14, HU 20; RN-34)
- Excluir a `Alumno` del filtro global de baja lógica. Las lecturas de alumnos activos usan `activo`; las que incluyen bajas lo siguen haciendo explícitamente, sin cambiar la auditoría. (HU 20, HU 22; RN-29, RN-35)
- Conservar el vínculo con el profesor asignado, los planes y el historial de entrenamientos; el profesor que siga asignado conserva el acceso de consulta que ya le corresponde. (HU 20, HU 22; RN-29, RN-35)

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: agrega el comando administrativo de baja de alumno, su autorización, la baja conjunta de perfil y cuenta, y explicita cómo distinguir alumnos activos en las lecturas.

## Impact

- **API:** un endpoint nuevo en `AlumnosController`, documentado en Swagger. Reutiliza el contrato HTTP de errores existente.
- **Aplicación y persistencia:** un caso de uso de alumnos y un puerto transaccional específico que no amplía los repositorios individuales para escribir el otro agregado.
- **Configuración ORM:** excluir solo a `Alumno` del filtro global y mantener la selección de activos en sus lecturas.
- **Datos:** al ejecutar el comando, cambian el estado y la auditoría del Alumno y su Usuario. No requiere cambios de esquema ni migraciones.

## Fuera de alcance

- Modificar el seed de identidad o asignar el permiso a algún rol como parte de este cambio.
- Cambiar los filtros de `Profesor` o de otras entidades. La exclusión de `Profesor` se abordará en su propia HU.
- Implementar la pantalla de confirmación, la nómina administrativa (HU 25) o un endpoint separado de preconfirmación.
- Dar de baja profesores, reactivar alumnos, reasignarlos o cambiar las reglas de consulta de planes y entrenamientos.
- Refactorizar el login, el refresh, el guard o la restauración de contraseña; agregar un helper de actividad del perfil o exponer una baja independiente de Usuario.
