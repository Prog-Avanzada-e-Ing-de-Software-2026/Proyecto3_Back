# Tasks

## 1. Colecciones y conservación de datos

- [x] 1.1 Añadir pruebas RED de recuperación de movilidad/core/fuerza y de migración de datos anteriores, incluidos orden y seis campos de auditoría; demostrar el fallo antes del cambio. Requisitos: Recuperación de los bloques del plan y Conservación de planes existentes.
- [x] 1.2 Implementar colecciones unidireccionales, retirar contenedores y bloque del VO y eliminar el catálogo sin consumidores; crear la nueva migración de asociaciones con validación previa y rollback, y actualizar las expectativas de migración existentes. Verificar GREEN de 1.1 y reversión/reaplicación sin pérdida de datos. Requisitos: Recuperación de los bloques del plan y Conservación de planes existentes.

## 2. Integridad de las asociaciones

- [x] 2.1 Añadir RED para compartir una inclusión en un mismo pivote, entre pivotes, entre planes y entre días, además de un caso válido con inclusiones distintas del mismo ejercicio. Implementar restricciones transaccionales y demostrar GREEN y rollback sin alterar la asociación original. Requisito: Pertenencia exclusiva de una inclusión.
- [x] 2.2 Añadir y ejecutar contra PostgreSQL 18 la prueba de dos transacciones concurrentes intentando compartir una inclusión en pivotes diferentes; verificar que solo una asociación se confirma y que no quedan duplicados. Requisito: Pertenencia exclusiva de una inclusión.

## 3. Verificación integral

- [x] 3.1 Ejecutar yarn typecheck, yarn lint, yarn test, yarn test:e2e y openspec validate decouple-ejercicio-planificado --strict; registrar evidencia y cualquier bloqueo de Docker sin sustituir PostgreSQL ni saltar tests. Revisar el diff y realizar verificación independiente por riesgo de migración y concurrencia. Requisitos: todos los de composicion-plan.

## Verification evidence

- RED: los 9 escenarios iniciales fallaron sobre el modelo anterior antes de implementar.
- GREEN final: yarn test test/integration/composicion-plan.spec.ts, 15 pruebas correctas en PostgreSQL 18; incluye los tres niveles de aislamiento, reversión, datos incompatibles y cuatro regresiones del verificador.
- yarn typecheck y yarn lint: correctos, sin advertencias finales.
- yarn test --maxWorkers=2: 43 archivos y 259 pruebas correctas. La concurrencia se limita para contener el uso de Docker; no se excluyen pruebas.
- yarn test:e2e: 5 archivos y 57 pruebas correctas.
- yarn check:docs: 177 referencias correctas. openspec validate decouple-ejercicio-planificado --strict y git diff --check: correctos.
- Verificación independiente: S1-S3 y los tres requisitos satisfechos; 4 pruebas propias correctas. El bloqueo inicial de SWC en el sandbox se resolvió ejecutando la misma copia aislada con autorización fuera del sandbox. Las cuatro pruebas se incorporaron como regresiones y pasaron nuevamente en el proyecto.
- No se aplicó ninguna migración a una base del usuario; solo Testcontainers. No se hicieron push, merge ni archivado. RDD deshabilitado por configuración local, sin modificarla.

## Workflow follow-up

- Planificación aprobada. El usuario autorizó «Hacelo dentro de la rama actual para que se sume al PR abierto»: implementar en feature/entidades-base-dominio, sin crear otra rama desde develop.
- No ejecutar migraciones fuera del entorno aislado sin autorización específica.
- Commit, publicación, resolución del hilo y archivado requieren sus autorizaciones correspondientes.
- El usuario autorizó el commit con «Genial, hace el/los commit correspondiente». Código, migración, pruebas y documentación se entregan juntos como una unidad coherente; la publicación sigue sin estar autorizada.
