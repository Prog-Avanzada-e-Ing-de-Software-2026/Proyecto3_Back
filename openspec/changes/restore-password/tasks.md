# Tasks

## 1. Configuración y persistencia

- [x] 1.1 Para «Enlace de restauración con vigencia configurable», probar lectura, validación de las dos claves y construcción del enlace con URL fija. Implementar el helper de Auth y documentar las claves en README, sin cambiar el `.env` real.
- [x] 1.2 Para «Enlace de restauración con vigencia configurable» y «Confirmación y consumo atómico de la restauración», probar en PostgreSQL 18 el esquema nullable, el índice único parcial, la restricción de pares y la conservación de credenciales existentes. Agregar la migración y los dos campos a `Usuario`.

## 2. Solicitar la restauración

- [x] 2.1 Para «Solicitud pública de restauración sin revelar la cuenta», probar DTO, ausencia de sesión, respuesta HTTP idéntica y no bloqueante ante cuenta ausente, no habilitada o SMTP demorado/fallido, y límites de admisión independientes de la identidad. Implementar controller, Swagger, caso de uso y despacho acotado.
- [x] 2.2 Para «Enlace de restauración con vigencia configurable» y «Auditoría de alta, edición y baja», probar que solo se emite a la dirección registrada de una cuenta habilitada, la persistencia conserva solo el hash, vencimiento y texto comparten la vigencia, reemisión invalida el anterior y contraseña y auditoría no cambian. Integrar el puerto existente de `Usuario` y `MAIL_SENDER`.

## 3. Confirmar la restauración

- [x] 3.1 Para «Confirmación y consumo atómico de la restauración» y «Auditoría de alta, edición y baja», probar el contrato HTTP, una contraseña inválida, un token desconocido, vencido, reemplazado o consumido, y un usuario o rol ya no habilitado, sin aceptar actor ni emitir sesión. Implementar DTO, controller, Swagger y caso de uso; reutilizar validación de credencial e `IPasswordHasher`.
- [x] 3.2 Para los mismos requisitos, probar contra PostgreSQL real confirmaciones simultáneas, rollback, par de campos en `null` y auditoría atribuida al usuario acreditado. Demostrar que solo la contraseña nueva permite login. Implementar la escritura transaccional en el puerto de `Usuario`.
- [x] 3.3 Documentar en AGENTS.md §6.2 la excepción puntual de auditoría acordada y comprobar que ninguna respuesta o log contiene token, enlace, hash o contraseña nueva.

## 4. Verificación

- [x] 4.1 Registrar los casos de HU 15 conforme a la estrategia de pruebas y preservar la regresión de login y del componente de correo. Ejecutar pruebas focalizadas, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate restore-password --strict` con PostgreSQL temporal y sin SMTP externo.

## Evidencia

- Antes de registrar los endpoints, las tres pruebas HTTP de la HU 15 fallaban
  con `404`. Después pasaron las 42 pruebas focalizadas de configuración,
  despacho, restauración HTTP y persistencia de PostgreSQL.
- La primera suite completa detectó cuatro pruebas históricas que sembraban con
  el esquema actual después de bajar a una migración anterior. Se ajustaron las
  fixtures para insertar identidad compatible y el caso de índices quedó
  fijado a su migración objetivo. Pasaron las 23 pruebas de esas tres suites.
- Candidato final: 476 tests y 57 e2e, typecheck, lint, verificación documental y
  OpenSpec estricto aprobados. Las pruebas usaron PostgreSQL 18 temporal y
  un doble de correo; no se contactó a SMTP externo.
- Verificación independiente sin bloqueantes: compilación, flujo de aplicación,
  vigencia, consumo, auditoría y estructura de la migración. El verificador no
  pudo abrir loopback en su sandbox; la ejecución HTTP y PostgreSQL reales se
  verificaron con las suites locales.
