# Tasks

## 1. Datos y excepción autorizada

- [x] 1.1 Extender en AGENTS.md y arquitectura la excepción solo a los nuevos seeds de profesores, alumnos y sus usuarios, sin alterar flujos de aplicación ni seeds de identidad; verificar coherencia y `yarn check:docs`. Requisitos: carga y compatibilidad.
- [x] 1.2 Preparar el manifiesto de 3 profesores y 10 alumnos con datos ficticios fijos, DNI de ocho dígitos, emails distintos y referencias a profesores; demostrar RED → GREEN de cantidad, unicidad por tipo, campos y referencias. Requisitos: datos ficticios y asignación inicial.

## 2. Profesores y sus usuarios

- [x] 2.1 Implementar el seed directo de profesores con administrador/rol activos, constructores de dominio y hasher existente; comprobar RED → GREEN desde el registro público con PostgreSQL real para altas, roles, relación, seis campos de ambas entidades y hash verificable contra DNI; documentar comando y credencial inicial. Requisitos: carga, credencial y auditoría.
- [x] 2.2 Implementar reconocimiento conservador y transacción por par; demostrar RED → GREEN de repetición, hash cambiado preservado, conflicto email/DNI/vínculo, cuenta aislada, bajas y rollback real si falla el perfil; incluir que el DNI no se trata como único entre tipos diferentes. Requisitos: identidad única, repetición y alta atómica.

## 3. Alumnos y carga conjunta

- [x] 3.1 Implementar el seed directo de alumnos reutilizando la política de carga de pares y los colaboradores existentes que correspondan; comprobar RED → GREEN de usuario propio, rol, hash, auditoría, profesor activo asignado y referencias ausentes/inactivas sin escrituras, además de repetición y rollback de Alumno. Requisitos: carga, asignación, credencial, repetición y atomicidad.
- [x] 3.2 Registrar `profesores`, `alumnos` y `personas`, reutilizar las funciones independientes en el orden correcto y documentar prerequisitos/datos ficticios en README; probar desde el runner el total de 13 pares, comandos independientes y ausencia de requisito S3. Requisitos: carga y compatibilidad.

## 4. Verificación integral

- [x] 4.1 Ejecutar diferencial de comandos existentes contra la base en estado aislado, permitiendo solo la ampliación de nombres disponibles; verificar que no se alteran catálogo, usuarios ajenos, credenciales previas ni inicialización de almacenamiento. Requisito: compatibilidad.
- [x] 4.2 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate seed-personas --strict`; verificar independientemente identidad/credenciales y atomicidad usando PostgreSQL 18 temporal y registrar evidencia o bloqueos sin probar contra servicios reales. Requisitos: todos.

## Workflow follow-up

- La ejecución contra la base real, publicación y archivado requieren autorización explícita independiente.

## Verification evidence

- 2026-12-01: RED antes de producción: comandos inexistentes (23 casos fallidos) y manifiesto ausente. GREEN final: 28 casos focales y suite completa de 49 archivos / 325 tests. Tipos, lint, build, referencias documentales (166) y OpenSpec estricto: código 0.
- E2E inicial sin base provisionada: 56/57, login recibió 500 en vez de 401. Reejecución con PostgreSQL 18 temporal y migraciones, sin .env: 57/57, código 0. No se desactivaron pruebas ni se modificó el código para ocultar ese fallo ambiental.
- Verificación independiente S1–S4: 24 probes derivados del contrato, 3 ejecutados por el verificador y 21 completados por el padre tras corregir únicamente el nivel de log de su arnés. CLI compilado, hashes reales, roles/asignaciones, auditoría, preservación, conflictos/bajas, rollback real y reintento de ambos tipos y diferencial de identidad contra 8fd3062: PASS. Dos regresiones de roles ausentes incorporadas.
- Sin ejecución contra la base real ni S3. RDD clone-local desactivado, sin cambiarlo. Sin migraciones, dependencias ni cambios de autenticación.
