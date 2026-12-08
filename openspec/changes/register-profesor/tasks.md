# Tasks

## 1. Reglas y preparación de identidad

- [x] 1.1 Extender el puerto de Profesor con la consulta histórica por documento y exclusión opcional por id, e invocarla desde el validador de dominio de RN-25. Verificar el documento normalizado, el rechazo por coincidencia y la exclusión del propio Profesor. Trazabilidad (Conflictos de identidad al dar de alta un Profesor, HU 17 y RN-25).
- [x] 1.2 Hacer que `CreateUsuarioUseCase.execute` devuelva el Usuario en memoria, con una credencial no vacía, y reutilizarlo directamente en el alta de Profesor. Conservar el guardado idempotente y el mínimo de contraseña en el flujo del administrador inicial. Trazabilidad (Conflictos de identidad al dar de alta un Profesor y Alta atómica de Profesor y Usuario, HU 17).

## 2. Alta conjunta

- [x] 2.1 Implementar el caso de uso de alta con las dos auditorías, el instante de ingreso explícito o por defecto y `Profesor.crear`. Verificar con reloj fijo y dobles de puertos que el documento duplicado impide escribir y que la solicitud válida entrega un Profesor activo con el Usuario correcto. Trazabilidad (Fecha de ingreso y confirmación del alta de Profesor, Conflictos de identidad al dar de alta un Profesor y Alta atómica de Profesor y Usuario).
- [x] 2.2 Implementar `createWithUsuario` en el adaptador con una transacción. Verificar contra PostgreSQL el error genérico si falla la escritura del perfil y que la operación no deje un Usuario ni un Profesor persistidos. Trazabilidad (Alta atómica de Profesor y Usuario).

## 3. API y verificación

- [x] 3.1 Integrar `POST /profesores` con DTO, Swagger, guard y actor existente. Verificar en HTTP los estados 401 y 403, los errores de campos obligatorios o inválidos y el rechazo de `activo` enviado. Trazabilidad (Solicitud de alta de Profesor).
- [x] 3.2 Verificar con HTTP y PostgreSQL las altas con fecha omitida y explícita, el 201 y su mensaje, el login con documento como texto, los conflictos incluyendo bajas y que un documento existente solo en Alumno permita el alta. Incluir un documento de menos de ocho caracteres con cero inicial para verificar que el documento registrado funciona como credencial. Trazabilidad (Fecha de ingreso y confirmación del alta de Profesor, Conflictos de identidad al dar de alta un Profesor y Alta atómica de Profesor y Usuario).
- [x] 3.3 Ejecutar `openspec validate register-profesor --strict`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Contrastar la evidencia con los cuatro requisitos de HU 17.
- [x] 3.4 Verificar en Integración el formato del DNI en el DTO y la traducción a conflicto por email o documento duplicado durante la transacción. Trazabilidad (Solicitud de alta de Profesor y Conflictos de identidad al dar de alta un Profesor).
