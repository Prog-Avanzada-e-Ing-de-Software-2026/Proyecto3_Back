# Design

## Context

Plan ya modela movilidad y core comunes, días de fuerza, ejercicios planificados y prescripciones semanales; no existe un caso de uso de alta listo para reutilizar. El runner ya proporciona el contexto de Nest y MikroORM. Las excepciones de catálogo y personas no cubren Plan.

## Decisions

- **Excepción solicitada para aprobación:** persistir directamente solo desde este seed con el EntityManager contextual y las entidades existentes. No añadir el ABM ni un caso de uso descartable. Verificar las invariantes del ejemplo y documentar el límite en AGENTS.md y arquitectura al implementar.
- Selección propuesta: dos alumnos del manifiesto de personas y sus profesores asignados, objetivos existentes (Fuerza e Hipertrofia), un ejercicio de movilidad y otro de core y dos días con ejercicios de fuerza del catálogo. Resolver por las claves del manifiesto y comprobar perfiles, usuarios, rol Profesor, asignaciones y baja lógica; no crear ni corregir datos faltantes ni requerir S3.
- Usar fechas fijas de demostración, cuatro semanas inclusivas y números siguientes al máximo histórico de cada alumno. Las fechas fijas permiten reconocer los ejemplos en reintentos y no garantizan vigencia indefinida.
- Auditar el grafo con el Usuario activo del profesor asignado que figura como autor, sin incluir el actor en datos de entrada. Completar los seis campos de auditoría con un mismo instante por alta.
- Comparar alumno y período y, para omitir una coincidencia, comprobar profesor, objetivo, bloques ordenados, días y prescripciones. Una baja en ese período con la identidad del ejemplo se reporta como conflicto, no se recrea.
- Validar y escribir en una única transacción. Bloquear las filas de los alumnos en orden estable entre ejecuciones del seed antes de comprobar solapamiento y numeración; esto no sustituye la protección que deberá implementar el futuro alta normal. No modificar tablas ni introducir dependencia.

## Risks / Trade-offs

Una carga dependiente de nombres y vínculos puede fallar tras una edición manual; se informa la dependencia y no se sobrescribe. Solo se admiten datos de demostración: no usar como generador de planes reales.

## Migration Plan

No hay migraciones. Se mantiene `feature/seed-catalogo` por pedido del usuario. Luego de catálogo y personas, se puede ejecutar `yarn db:seed planes`. Revertir código no borra datos; cualquier limpieza necesita autorización independiente.

## Verification

Test-first desde el runner y PostgreSQL 18 temporal: comprobar las dos raíces, bloques, pivotes, orden, fechas, numeración, auditoría y prescripciones; preservación en reintento; rechazo por dependencias y solapamiento; rollback real ante fallo dependiente. Verificar el registro de comandos existentes y que `planes` no requiera S3. Sin acceso a servicios reales.
