# Design

## Context

La HU 15 será el primer consumidor. El usuario aprobó preparar SMTP en `common/` antes de contar con dos consumidores, como excepción puntual a AGENTS.md §5.2. No se crean consumidores ficticios ni se cambia la regla general. Se sigue el precedente de composición explícita de `add-common-object-storage`.

## Goals / Non-Goals

**Goals:** aislar SMTP, hacer configurable el remitente y verificar el contrato sin usar un proveedor real.

**Non-Goals:** definir solicitudes de restauración, códigos o enlaces, plantilla, persistencia de la credencial de recuperación o contratos HTTP. La segunda entrega ampliará `identidad-usuario` y cubrirá los cinco criterios de la HU 15.

## Decisions

### Contrato mínimo y activación explícita

En `common/application/mail/`, declarar un puerto `IMailSender` con una operación `send` para un destinatario, asunto y cuerpo de texto; no exponer detalles de Nodemailer. En `common/infrastructure/mail/`, implementar un adaptador SMTP y un `MailModule` que exporte el token de inyección. El adaptador reutiliza un único transportador por instancia del módulo.

No registrar el módulo como global ni importarlo en `AppModule` o `AuthModule` en esta entrega. Tampoco ejecutar `verify()` al arrancar. Se descarta invocar Nodemailer desde el futuro caso de uso porque lo acopla al transporte, y se descarta una cola en esta entrega porque aún no existe un flujo de negocio que decida su entrega y reintentos.

### Configuración y transporte

Usar Nodemailer 10, que incluye sus propias declaraciones TypeScript. Reutilizar la carga de entorno existente. Leer las siete claves al resolver el proveedor de configuración. Interpretar `SMTP_SECURE` estrictamente como `true` o `false`, sin convertir mediante truthiness. Pasar usuario y contraseña como credenciales explícitas y construir el remitente a partir de `MAIL_FROM_EMAIL` y `MAIL_FROM_NAME`.

Con `SMTP_SECURE=true` usar TLS implícito (habitualmente puerto 465); con `false`, exigir STARTTLS (`requireTLS: true`, habitualmente puerto 587). No desactivar la validación del certificado ni permitir caída a texto claro. Mantener deshabilitado el logging SMTP de Nodemailer y acotar los tiempos de conexión y operación. Referencia: [documentación SMTP de Nodemailer](https://nodemailer.com/smtp).

### Frontera de errores

Traducir rechazos y fallos SMTP a un error técnico estable del puerto, sin exponer al consumidor la excepción cruda de Nodemailer, los datos de configuración ni el mensaje. El transporte no conoce HTTP, destinatarios de negocio ni plantillas.

## Risks / Trade-offs

- La aceptación SMTP no garantiza entrega al buzón. No se promete reintento ni confirmación de entrega.
- Un servidor caído no impide iniciar la aplicación actual. El error se detecta al enviar, y la segunda entrega decidirá cómo manejarlo sin revelar si existe la cuenta.
- Sin proveedor real no se prueba compatibilidad con credenciales o políticas del entorno de despliegue.

## Migration Plan

No afecta entidades, migraciones, datos ni configuración real. Documentar las siete claves en el README, con valores en blanco según el bloque solicitado. El rollback consiste en revertir código, documentación, manifiesto y lockfile; no hay recursos externos que revertir.

## Verification

Usar Vitest con un módulo mínimo de NestJS y un doble del transporte SMTP para configuración, composición y fallos. Verificar el cifrado requerido contra un servidor SMTP local de prueba que no ofrezca STARTTLS, con credenciales y mensaje ficticios. No conectar a un proveedor externo ni usar secretos reales.
