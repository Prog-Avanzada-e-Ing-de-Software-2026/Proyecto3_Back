# Tasks

## 1. Carga interna (HU 1)

- [x] 1.1 Documentar la excepción aprobada y definir dos ejemplos con fechas fijas; comprobar referencias, estructura y prescripciones de los datos.
- [x] 1.2 Registrar el seed sin S3, resolver dependencias y guardar ambos grafos con la auditoría indicada; observar RED → GREEN en la integración contra PostgreSQL 18 temporal.
- [x] 1.3 Verificar con pruebas reales el reintento sin cambios, el rechazo de dependencias y solapamientos, y el rollback si falla una escritura.

## 2. Cierre

- [x] 2.1 Documentar comando y orden de carga en README; verificar compatibilidad del runner y ejecutar typecheck, lint, build, test, e2e aislados, check:docs y OpenSpec estricto.

## Verification evidence

- RED: el runner no reconocía `planes`. GREEN: suite focalizada 19/19, incluida la concurrencia y la reversión ante un fallo en el segundo plan.
- Suite completa: 354 tests; e2e: 57 sobre PostgreSQL 18 temporal; typecheck, lint, build, check:docs y OpenSpec estricto sin errores. La suite focalizada se repitió tras reforzar las pruebas.
- Tres probes independientes ejecutados por el orquestador ante una restricción del binding de SWC en el entorno del verificador: concurrencia de procesos, rollback del lote y numeración histórica. Sin acceso a servicios reales.
