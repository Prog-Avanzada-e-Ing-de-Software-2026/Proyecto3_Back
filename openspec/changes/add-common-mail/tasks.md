# Tasks

## 1. Configuración y composición

- [x] 1.1 Para «Configuración explícita de correo», escribir pruebas de configuración válida, faltante e inválida, incluyendo `SMTP_SECURE=false` y errores sin valores sensibles. Observar RED y luego implementar el lector.
- [x] 1.2 Para el mismo requisito, probar que un módulo consumidor resuelve el puerto sin abrir conexiones y que la aplicación actual arranca sin SMTP; observar RED en la composición nueva y luego implementar el módulo importable.

## 2. Adaptador SMTP

- [x] 2.1 Para «Envío autenticado y cifrado con remitente configurado», probar el mapeo del mensaje, ambos modos TLS y el rechazo sin STARTTLS contra un servidor local de prueba; observar RED, integrar Nodemailer y verificar GREEN.
- [x] 2.2 Para «Fallo de envío seguro para el consumidor», probar fallos de conexión y rechazos sin credenciales ni contenido en el error o los logs; observar RED antes de implementar la traducción.
- [x] 2.3 Documentar en el README las siete variables, los modos TLS y la activación explícita. No modificar el `.env` real.

## 3. Verificación

- [x] 3.1 Ejecutar las pruebas focalizadas y `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-common-mail --strict`. Registrar los resultados y las dependencias de entorno sin afirmar compatibilidad con un SMTP real.

## Evidencia

- Las pruebas focalizadas fallaron antes de implementar los módulos y pasaron
  después (26 casos, incluido el rechazo de SMTP local sin STARTTLS). Se repitieron
  después de incorporar la aserción de identidad del certificado.
- `yarn typecheck`, `yarn lint`, `yarn check:docs` y la validación estricta pasaron.
- `yarn test` (434 casos) y `yarn test:e2e` (57 casos) pasaron con PostgreSQL 18
  temporal y sin las variables SMTP ni el `.env` real.
- Verificación independiente de los tres requisitos: sin bloqueantes. No se
  realizó un envío a través de un proveedor externo.
