# Proposal

## Why

Después de cargar el catálogo se necesitan profesores y alumnos ficticios con usuarios propios para probar la aplicación sin altas manuales. El usuario permite guardar correos y DNI inventados en el repositorio y autorizó extender la excepción de persistencia directa a estos nuevos seeds y sus usuarios.

## What Changes

- Agregar `yarn db:seed profesores`, `alumnos` y `personas`; el compuesto carga profesores antes de alumnos.
- Proponer 3 profesores y 10 alumnos con datos ficticios fijos, cada uno con su propio Usuario y el rol correspondiente.
- Asignar los alumnos a los profesores activos de la selección, según el alta requerida por HU 16 y RN-26.
- Usar el documento como contraseña inicial, hasheado con la implementación existente, conforme a RN-33. No agregar una contraseña distinta ni persistirla en texto plano.
- Crear cada par Usuario–perfil de forma atómica; repetir preserva los pares existentes y sus credenciales, sin duplicar ni apropiarse de otras cuentas.
- Extender únicamente para estos seeds la excepción de acceso directo al ORM, conservando constructores de dominio, auditoría y reglas de unicidad.

## Capabilities

### New Capabilities

- `personas-iniciales`: carga inicial repetible de profesores y alumnos ficticios con sus identidades y asignaciones.

### Modified Capabilities

Ninguna. Se respeta `identidad-usuario`: este cambio agrega una vía de carga interna, no modifica autenticación, roles, contratos HTTP ni las reglas generales de los perfiles.

## Impact

Registro y nuevos archivos en `src/seeder/`, datos ficticios, pruebas de integración, README y excepción acotada en AGENTS.md y arquitectura. Se reutilizan Usuario, Profesor, Alumno, Rol y el servicio de hashing vigente. Sin migraciones ni dependencias nuevas; sin necesidad de S3. Trazabilidad: HU 16 y HU 17; RN-25, RN-26, RN-32, RN-33 y RN-34.

## Fuera de alcance

ABM HTTP, planes o entrenamientos de ejemplo, cambio de contraseña, recuperación de cuentas, nuevos permisos, modificación de los seeds de identidad, reactivación, reasignación de alumnos existentes y ejecución contra una base remota. No se modifica ni se ejecuta nuevamente el catálogo.

## Supuestos para aprobación

- Cantidad propuesta: 3 profesores y 10 alumnos, con DNI ficticios de ocho dígitos y correos de demostración distintos. Los nombres, teléfonos, fechas y asignaciones concretas se fijarán en un manifiesto revisado.
- `ADMIN_INICIAL_EMAIL` identifica al administrador activo que audita todas las altas. Los roles existentes y, para el seed independiente de alumnos, los profesores necesarios deben estar cargados.
- Los datos son de demostración; la contraseña inicial coincide con el documento porque lo exige el dominio, no porque se considere una credencial segura para producción.
- La autorización de la excepción permite esta planificación; la implementación requiere un pedido explícito posterior.
