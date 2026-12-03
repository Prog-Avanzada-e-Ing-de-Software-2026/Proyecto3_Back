# Proposal

## Why

Completar la [HU 15](../../../docs/dominio/User%20Stories.md#hu-15---restaurar-contraseña): un usuario que perdió su contraseña debe poder recuperarla por correo sin que terceros puedan averiguar si su cuenta existe.

## What Changes

- Exponer en Auth dos operaciones públicas: solicitar un enlace por email y confirmar una contraseña nueva con el token recibido.
- Emitir como máximo un enlace utilizable por usuario, con vencimiento configurable, y conservar solo el hash del token.
- Usar un único valor de vigencia, leído del entorno por un helper, para el vencimiento persistido y el plazo informado en el correo.
- Al solicitar, no modificar la auditoría de `Usuario`. Al confirmar, actualizar contraseña y auditoría y consumir el token en una única transacción.
- Reutilizar el módulo de correo entregado en `add-common-mail`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `identidad-usuario`: agrega la restauración por correo de un solo uso y especifica su alcance en la auditoría existente.

## Impact

Auth incorpora contratos HTTP y Swagger, configuración de restauración y una migración aditiva de `usuario`. La solicitud es la única excepción de auditoría acordada: por sí sola no acredita al dueño de la cuenta. El frontend recibe un contrato de enlace; su pantalla es responsabilidad de una entrega aparte.

## Fuera de alcance

- Implementar la pantalla del frontend, usar PIN, mantener historial de enlaces, entregar un segundo correo o iniciar sesión al confirmar.
- Cambiar login, permisos efectivos, revocación de sesiones existentes o la política global de contraseñas.
- Sustituir Nodemailer, agregar infraestructura externa de colas o enviar correos reales durante la verificación.
