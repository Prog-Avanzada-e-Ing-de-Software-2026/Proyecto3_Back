## Purpose

Proveer envío de correo autenticado y cifrado para los módulos del backend que lo necesiten, empezando por la futura restauración de contraseña (HU 15).

## ADDED Requirements

### Requirement: Configuración explícita de correo

El componente SHALL validar `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM_EMAIL` y `MAIL_FROM_NAME` al activarse, sin conectarse al servidor SMTP. La aplicación que no active el componente MUST NOT requerir estas variables.

#### Scenario: Configuración válida

- **GIVEN** un host, puerto entero entre 1 y 65535, `SMTP_SECURE` igual a `true` o `false`, credenciales no vacías y un remitente con email válido y nombre no vacío
- **WHEN** se activa el componente
- **THEN** queda disponible para enviar sin abrir una conexión SMTP durante la activación

#### Scenario: Configuración faltante o inválida

- **GIVEN** que falta una variable requerida o su valor es inválido
- **WHEN** se activa el componente
- **THEN** la activación falla e identifica la clave inválida sin revelar su valor ni otros datos del entorno

#### Scenario: Aplicación sin consumidor de correo

- **GIVEN** que la aplicación no activa el componente
- **WHEN** inicia sin variables de correo
- **THEN** la ausencia de SMTP no impide su arranque

### Requirement: Envío autenticado y cifrado con remitente configurado

El componente SHALL enviar mensajes de texto con el destinatario, asunto y cuerpo indicados por el consumidor, y con el nombre y email del remitente tomado de la configuración. MUST usar autenticación SMTP únicamente sobre una conexión con cifrado y certificado válido.

#### Scenario: Entrega al servidor SMTP

- **GIVEN** un mensaje y un servidor SMTP autenticado que lo acepta con TLS implícito o STARTTLS según la configuración
- **WHEN** el consumidor solicita el envío
- **THEN** el servidor recibe el mensaje con el remitente configurado y el componente informa que el servidor lo aceptó, sin garantizar entrega al buzón final

#### Scenario: STARTTLS requerido pero no disponible

- **GIVEN** `SMTP_SECURE=false` y un servidor que no ofrece STARTTLS
- **WHEN** el consumidor solicita el envío
- **THEN** el componente informa un fallo sin enviar las credenciales ni el mensaje en claro

### Requirement: Fallo de envío seguro para el consumidor

El componente SHALL comunicar los fallos SMTP como errores técnicos de correo, sin propagar detalles del proveedor, credenciales ni contenido del mensaje en el error o en sus logs.

#### Scenario: SMTP rechaza o no acepta el envío

- **GIVEN** un rechazo del servidor o un fallo de conexión
- **WHEN** el consumidor solicita un envío
- **THEN** recibe un error de correo sin datos sensibles y no un resultado exitoso
