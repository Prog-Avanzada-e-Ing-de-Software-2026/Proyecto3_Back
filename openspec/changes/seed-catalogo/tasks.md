# Tasks

## 1. Datos y excepción de carga inicial

- [x] 1.1 Documentar en AGENTS.md y arquitectura la excepción autorizada para los nuevos seeds, incluida la lectura del actor, sin cambiar los flujos normales ni identidad; verificar referencias con `yarn check:docs`. Requisitos: auditoría, compatibilidad y carga del catálogo.
- [x] 1.2 Preparar el manifiesto propuesto de 30 ejercicios, traducciones, instrucciones españolas y catálogos locales, fijando el commit de origen y conservando avisos; escribir primero pruebas de nombres únicos y referencias completas y observar RED → GREEN. Requisito: selección en español.
- [x] 1.3 Preparar solo las miniaturas seleccionadas y sus atribuciones; comprobar correspondencia con IDs, formato y bytes mediante pruebas locales reproducibles. Requisitos: selección en español y fotos en bucket.

## 2. Catálogos de referencia

- [x] 2.1 Implementar la resolución del administrador activo por ADMIN_INICIAL_EMAIL y los seeds directos de categorías, materiales, unidades y objetivos; verificar primero RED y luego GREEN sobre PostgreSQL aislado para altas, seis campos de auditoría, actor ausente, segunda ejecución, datos existentes y conflicto con baja. Requisitos: carga, repetición y auditoría.
- [x] 2.2 Registrar los cuatro comandos y documentar su orden y prerequisitos; probar su ejecución pública y las regresiones de identidad sin S3, incluyendo nombre desconocido. Requisitos: carga y compatibilidad.

## 3. Ejercicios y fotos

- [x] 3.1 Implementar el seed de ejercicios y su composición con OBJECT_STORAGE sin inicialización global; demostrar RED → GREEN de referencias previas a cualquier subida, persistencia con relaciones y auditoría, claves/bytes/MIME enviados y ausencia de URL firmada persistida. Requisitos: selección, fotos, carga y auditoría.
- [x] 3.2 Incorporar pruebas RED → GREEN de repetición sin subidas ni sobrescrituras, falla de subida sin alta de ejercicio y falla de persistencia con reintento bajo la misma clave; usar PostgreSQL real y doble del puerto de almacenamiento. Requisitos: repetición y fotos.
- [x] 3.3 Registrar `ejercicios` y el compuesto `catalogo`, reutilizando los seeds independientes; documentar claves de fotos, límites de rollback y comandos; verificar orden completo y compatibilidad mediante el runner. Requisitos: carga conjunta, fotos y compatibilidad.

## 4. Verificación integral

- [x] 4.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate seed-catalogo --strict`; comprobar en infraestructura aislada que la carga conjunta es repetible y comparar los comandos existentes con la base, documentando fallos o limitaciones sin usar el bucket real. Requisitos: todos.

## Workflow follow-up

- La prueba o ejecución contra el bucket real requiere confirmar destino, operación y credencial autorizada; no se efectúa como consecuencia automática de aprobar o validar estos artefactos.
- Archivar únicamente con tareas completadas, comprobaciones aplicables en verde y aprobación del usuario.

## Verification evidence

- 2026-12-01: RED observado antes de implementar (comandos no registrados; manifiesto inexistente). GREEN: pruebas focalizadas 25/25; suite 50 archivos y 322 tests; e2e 57/57. Typecheck, lint, build, documentación (167 referencias) y validación OpenSpec estricta: código 0.
- Verificación independiente del CLI compilado contra PostgreSQL 18 temporal y servidor S3 local: cinco catálogos, auditoría, referencias, idempotencia, bajas, fallos de subida y persistencia, claves estables y assets compilados. Diferencial de comandos y datos de identidad contra 8fd3062: compatible, salvo ampliación deliberada de nombres disponibles.
- No se ejecutó la carga contra la base ni el bucket reales. RDD desactivado por preferencia clone-local, sin modificarla.
