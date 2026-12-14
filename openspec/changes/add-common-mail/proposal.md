# Proposal

## Why

Separar el transporte de correo del flujo de restauración de contraseña permite verificar SMTP sin acoplar Auth a un proveedor ni adelantar decisiones sobre la credencial de recuperación.

## What Changes

- Entregar un componente inyectable de envío de correo en `common/`, con Nodemailer como adaptador SMTP.
- Validar y documentar las siete variables de configuración indicadas, sin modificar el `.env` real.
- Mantener la integración desactivada para la aplicación actual: ningún módulo de negocio la importa en esta entrega.

## Capabilities

### New Capabilities

- `mail-delivery`: configuración y envío autenticado de mensajes de texto a través de SMTP cifrado.

### Modified Capabilities

Ninguna. Este cambio habilita la HU 15, pero no implementa sus criterios de aceptación ni altera las reglas de negocio.

## Impact

Futura implementación en `src/common/application/mail/` y `src/common/infrastructure/mail/`, con dependencia de Nodemailer (tipos incluidos) y documentación en el README.

## Fuera de alcance

- Solicitud y confirmación de restauración, controller, DTO, Swagger, generación y uso de enlaces o códigos, plantillas y persistencia. Se especificarán en una segunda entrega sobre `identidad-usuario`.
- Envío masivo, adjuntos, HTML, colas, reintentos y verificación contra un proveedor real.
- Cambios en datos, migraciones, sesiones, permisos o consumidores actuales.
