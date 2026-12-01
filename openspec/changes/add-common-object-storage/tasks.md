# Tasks

Estado: implementación autorizada por el usuario y completada en `feature/add-common-object-storage`; sin publicación ni archivado.

## 1. Configuración y composición común

- [x] 1.1 Agregar las dos dependencias S3 con Yarn y el contrato de almacenamiento y error técnico común descritos en design.md (requisitos de subida, eliminación, enlaces y fallos); verificar instalación, lockfile y typecheck sin dependencias del SDK en el contrato.
- [x] 1.2 Implementar la configuración validada y el módulo importable explícitamente, sin registrarlo en AppModule (requisitos de configuración e incorporación); demostrar RED → GREEN con Vitest para las cinco variables, valores vacíos/ausentes, URL inválida, región y bucket sin defaults, inicialización sin red y resolución del puerto en un módulo NestJS de prueba.
- [x] 1.3 Documentar las cinco variables, `assets` y `us-east-1` como ejemplos y la importación explícita en README (requisitos de configuración e incorporación); verificar que no contiene secretos, no exige modificar el `.env` real y explica que el bucket debe existir y no se crea al arrancar.

## 2. Operaciones del adaptador

- [x] 2.1 Implementar subida de bytes con clave y tipo de contenido (requisito de subida); demostrar RED → GREEN sobre el contrato público con doble del cliente, comprobando bucket, clave, bytes, ContentType y resultado posterior a confirmación, y documentar el contrato técnico en README sin ejemplos de casos de uso.
- [x] 2.2 Implementar eliminación por clave (requisito de eliminación); demostrar RED → GREEN para eliminación aceptada y ausencia del objeto conforme a S3, y documentar su semántica idempotente.
- [x] 2.3 Implementar firma de lectura con vigencia explícita (requisito de enlaces); demostrar RED → GREEN para 3600 segundos, límites 1 y 604800, rechazos de valores inválidos y ausencia de descarga o consulta de existencia, y documentar que la URL vence y no debe persistirse.
- [x] 2.4 Traducir fallos de las tres operaciones al error común (requisito de fallos); demostrar RED → GREEN para cada operación, con causa interna conservada y mensaje propio sin credenciales, enlaces firmados ni acoplamiento HTTP, y documentar el tratamiento interno de la causa.

## 3. Verificación conjunta

- [x] 3.1 Verificar los seis requisitos con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `openspec validate add-common-object-storage --strict`; comprobar que la aplicación actual sigue sin exigir configuración S3, que no cambian entidades ni migraciones y que no existen endpoints, consumidores ficticios o casos de uso nuevos. Registrar resultados y bloqueos reales sin usar Neon ni secretos reales.

## Workflow follow-up

- Implementar únicamente después de aprobación humana explícita, en `feature/add-common-object-storage` desde `develop`, salvo autorización expresa de otra rama.
- Archivar solo tras completar las tareas, verificar el cambio y recibir autorización del usuario.

## Verification evidence

- Test-first: 26 fallos y 1 éxito observados con implementaciones mínimas sin comportamiento; luego las 27 pruebas originales pasaron. Se incorporaron 3 regresiones adicionales con el firmador real, todas sin red.
- `yarn test src/common/infrastructure/storage`: 2 archivos, 30 pruebas aprobadas.
- `yarn typecheck` y `yarn lint`: código de salida 0 tras agregar las regresiones.
- `yarn test`: las 294 aserciones pasaron, pero el cierre de PostgreSQL de `pagination-query-helper.spec.ts` agotó el timeout de 10000 ms. No se cambiaron tests ni timeouts existentes.
- Diagnóstico: `yarn test test/integration/pagination-query-helper.spec.ts` pasó aislado (5 pruebas). `yarn test --maxWorkers=2` pasó completo (46 archivos, 294 pruebas); esta corrida precedió a las 3 regresiones adicionales, verificadas después en la suite focalizada de 30 pruebas.
- `yarn test:e2e`: 5 archivos, 57 pruebas aprobadas.
- `yarn check:docs`: 166 referencias verificadas.
- Verificación independiente: los seis requisitos aprobados con SDK y firmador reales, transporte local simulado, sin Neon ni credenciales reales; typecheck independiente aprobado. El ejecutor principal repitió satisfactoriamente sus probes.
- AppModule, main, entidades y migraciones permanecen sin cambios. No hay comandos existentes que compartan el código nuevo; no aplica una comparación diferencial de comandos.
- RDD: desactivado por preferencia local; no se inició revisión nativa.
- Risk: item 2 (manejo de credenciales), item 5 (dependencias nuevas). Sin cambios en autenticación ni permisos existentes.

- Verificación previa al commit: `yarn typecheck`, `yarn lint` y validación OpenSpec estricta aprobados; `yarn test --maxWorkers=2` aprobó los 47 archivos y las 297 pruebas, incluidas las regresiones del firmador real.
