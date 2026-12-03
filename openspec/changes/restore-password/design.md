# Design

## Context

`Auth` ya conoce la elegibilidad de inicio de sesión y utiliza Argon2id mediante `IPasswordHasher`. El cambio `add-common-mail` ya ofrece el puerto `MAIL_SENDER`, sin lógica de restauración. El frontend implementará la pantalla que abre el enlace; el backend solo define cómo construirlo y confirmar la restauración.

## Goals / Non-Goals

**Goals:** cumplir la HU 15 con un enlace opaco por usuario, una vigencia configurable y confirmación atómica, sin revelar si el email existe.

**Non-Goals:** agregar dependencias, una tabla de historial, una cola externa, un segundo correo o revocación de sesiones existentes. El token de restauración no se acepta como sesión y la confirmación no emite cookies.

## Decisions

### 1. Configuración y enlace

- `AUTH_RESTORACION_TTL_SEGUNDOS`: entero positivo requerido, validado por un helper de configuración de Auth al activar el flujo. `1200` es un ejemplo, no un valor por defecto. Rechazar vigencias que no puedan representarse como fecha; nunca corregir una entrada inválida silenciosamente.
- `AUTH_RESTORACION_URL_FRONTEND`: URL absoluta de la pantalla, definida por el despliegue; HTTPS salvo loopback para desarrollo o pruebas. No aceptar la URL, el host ni el destino de redirección de la solicitud. Agregar el parámetro `token` con la API de URL.
- Resolver la configuración una sola vez. El caso de uso toma el instante de emisión, calcula el vencimiento y pasa la misma vigencia al texto del correo. Mostrar la duración sin redondearla hacia arriba: por ejemplo, 1200 segundos se expresan como 20 minutos. Verificar contra el vencimiento persistido, no contra el valor actual de configuración.
- El frontend abre el enlace sin consumirlo y entrega el token únicamente en el cuerpo del POST de confirmación. La pantalla no debe propagar el enlace en el referer ni enviarlo a analítica; usar `Referrer-Policy: no-referrer`. El token, el enlace completo, el hash y la contraseña nueva no salen en respuestas ni logs.

### 2. Solicitud pública y entrega

`RequestPasswordResetUseCase` normaliza el email como login y admite el trabajo antes de consultar la identidad. Usar un despachador en memoria, acotado y sin esperas dependientes de la cuenta en el camino al `202`; el trabajo admitido se ejecuta fuera de la petición con un contexto ORM aislado provisto por infraestructura. Es una decisión propuesta para mantener el mismo comportamiento HTTP sin agregar infraestructura de colas. No se promete entrega duradera tras un reinicio.

Aplicar límites de admisión por origen y email normalizado (la misma regla para cuentas existentes y ausentes) antes de consultar datos; acotar pendientes y concurrencia del envío. No basar límites, estado ni cuerpo en la existencia de la cuenta. Un fallo de persistencia o SMTP después de aceptar la solicitud produce diagnóstico sin credenciales, destinatario ni enlace; no altera el `202`. No reintentar automáticamente.

En el trabajo admitido, comprobar que el `Usuario` y su rol siguen habilitados como en login. Generar 32 bytes con `node:crypto`, codificar a base64url y calcular el hash SHA-256 del token. Guardar el hash y su vencimiento antes de invocar `MAIL_SENDER`, usando el email registrado, no la cadena recibida. Una nueva emisión reemplaza la anterior. No modificar `passwordHash` ni ningún campo de auditoría durante la emisión.

Se descartan un PIN corto (más restricciones de intentos), un JWT (igual requiere estado para invalidar el uso anterior) y esperar SMTP antes de responder (su latencia distingue cuentas).

### 3. Confirmación, concurrencia y auditoría

`ConfirmPasswordResetUseCase` valida la contraseña con la regla que ya usa el alta, calcula el hash del token recibido y reutiliza `IPasswordHasher` para la contraseña nueva. No usa el secreto JWT. El controlador solo adapta DTO, respuestas y Swagger; usa el filtro compartido para errores.

Ampliar `IUsuarioRepository` con operaciones específicas de emisión y confirmación. La implementación MikroORM de confirmación abre una transacción contextual, verifica el hash y su vigencia, serializa el consumo ante confirmaciones/reemisiones concurrentes y revalida la elegibilidad del usuario y su rol. Usar bloqueo de fila o actualización condicional y respetar el mismo orden de locks si hay más de una fila involucrada. La condición del token debe verificarse al consumirlo, no solo en una lectura previa.

Una confirmación exitosa escribe el nuevo `passwordHash`, limpia `tokenRestauracionHash` y `tokenRestauracionVenceEn` a `null`, fija `updatedAt` y usa como `updatedById` el ID del `Usuario` acreditado por el token. Todo se confirma o revierte junto. La prueba queda limitada a restaurar esa contraseña; no crea una sesión ni permite aceptar un actor del cliente.

La emisión sin auditoría y la procedencia del actor de confirmación son excepciones acotadas que la implementación debe documentar en AGENTS.md §6.2. Si la cuenta o el rol están dados de baja, no se emite ni se acepta un enlace. La restauración no modifica altas, bajas, roles, contraseña inicial ni permisos.

## Risks / Trade-offs

- La respuesta genérica evita revelar el estado de la cuenta; separar el envío también evita que la latencia SMTP lo revele. Verificar que ningún trabajo dependiente de la cuenta bloquee el resultado HTTP.
- El envío no es transaccional con PostgreSQL. Si falla SMTP puede quedar un hash sin enlace entregado; una nueva emisión lo reemplaza. No se revierte después del envío: el proveedor podría haber aceptado el correo antes de reportar un fallo.
- Importar `MailModule` en Auth requiere sus siete variables y las dos de restauración en los entornos que arrancan el módulo. Proveer valores aislados y un doble del puerto en CI; documentarlas en el README, no editar el `.env` real.
- Los límites locales no se comparten entre instancias; en un despliegue con múltiples réplicas, aplicar también los límites en el punto de entrada compartido. Referencia de seguridad: [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Migration Plan

Agregar en `usuario` `token_restauracion_hash` (texto) y `token_restauracion_vence_en` (`timestamptz`), ambas columnas nullables. Las cuentas existentes empiezan con ambas nulas; no se reescriben credenciales ni se modifican las seis columnas de auditoría. Usar un índice único parcial para búsquedas por hash no nulo, y una restricción para que los campos se encuentren siempre ambos nulos o ambos completos.

Desplegar primero el esquema aditivo, después el código con configuración válida. Ante rollback, retirar primero el código que emite o confirma enlaces; revertir la migración solo cuando no haya instancias que la usen y exista autorización para perder enlaces pendientes. Nunca intentar restituir las contraseñas que los usuarios hayan cambiado.

## Verification

Vitest test-first por escenario. Probar aplicación con puertos y reloj controlado; HTTP con DTO, guard global, respuesta uniforme, correo demorado/fallido y ausencia de datos sensibles. Probar contra PostgreSQL 18 real con Testcontainers migración, auditoría, expiración, concurrencia, rollback y login real con contraseña anterior y nueva. Usar exclusivamente un doble del puerto de correo, sin enviar a un proveedor externo.
