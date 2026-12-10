# Tasks

El código de alta, Swagger y los permisos están implementados. La suite de integración de HU 16 vive en `test/integration/hu-16-alta-alumno.spec.ts` y cubre los casos ALUM-ALTA-01..17.

## 1. Dominio y colaboración entre módulos

- [x] 1.1 Implementar la asignación inicial en Alumno y una comprobación de elegibilidad reutilizable para Profesor. Probar [RN-26] en dominio y preservar la creación sin profesor en los flujos que la admiten. Vinculado a «Elegibilidad del Profesor en el alta de Alumno».
- [x] 1.2 Incorporar la comprobación histórica del DNI al puerto de Alumno y la lectura por ID incluyendo bajas como caso de uso exportado de Profesores, sin exportar su repositorio. Verificar el tratamiento del documento y la lectura de profesores activos, dados de baja e inexistentes en las pruebas de orquestación e integración correspondientes. Vinculado a «Unicidad de documento y email al dar de alta un Alumno» y «Elegibilidad del Profesor en el alta de Alumno».

## 2. Alta, persistencia y HTTP

- [x] 2.1 Implementar la orquestación de alta con `CreateUsuarioUseCase`, el actor autenticado y el resultado del comando. Probar el DNI normalizado como credencial inicial [RN-33], la selección de rol [RN-32], los rechazos previos a la escritura y las fechas y auditoría. Vinculado a «Alta atómica del Alumno y su Usuario».
- [x] 2.2 Implementar la escritura atómica en el repositorio de Alumno, el bloqueo compartido con la baja y la traducción de las restricciones únicas. Probar con PostgreSQL real conflictos por documento/email (incluidas bajas), altas concurrentes, rollback sin cuenta huérfana y ambos órdenes con la baja de Profesor [RN-25] [RN-26] [RN-27] [RN-32]. Vinculado a «Unicidad de documento y email al dar de alta un Alumno», «Elegibilidad del Profesor en el alta de Alumno» y «Alta atómica del Alumno y su Usuario».
- [x] 2.3 Exponer y documentar `POST /api/alumnos` en Swagger con DTO y errores vigentes. Probar por HTTP autorización, campos/formato, respuesta y auditoría de alta sin credenciales ni datos internos. Vinculado a «Acceso al alta de Alumno y al selector de Profesor», «Validación de la solicitud de alta de Alumno» y «Alta atómica del Alumno y su Usuario».
- [x] 2.4 Reconciliar `alumno:crear` y `profesor:consultar` para Administrador sin quitar asignaciones existentes. Probar el seed y la reutilización del listado activo por nombre, sin cambiar sus guardas. Vinculado a «Acceso al alta de Alumno y al selector de Profesor».

## 3. Verificación integrada

- [x] 3.1 Ejecutar `openspec validate register-alumno --strict`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Confirmar que las pruebas de integración usaron PostgreSQL real y que el contrato Swagger coincide con el HTTP observado.

## 4. Refactor de persistencia del alta

- [x] 4.1 Retirar `asignarProfesor()` del adaptador. El puerto recibe la instantánea `{ id, activo }` del Profesor y devuelve `creado`, `profesor_no_encontrado` o `profesor_estado_modificado`; el caso de uso captura la instantánea tras la prevalidación y traduce los resultados. El adaptador compara identidad y actividad bajo el bloqueo, reatacha la referencia vigente y no ejecuta reglas de dominio. Vinculado a «Elegibilidad del Profesor en el alta de Alumno» y «Alta atómica del Alumno y su Usuario».
- [x] 4.2 Probar la traducción de los resultados en aplicación, la baja del Profesor entre la lectura y el bloqueo con PostgreSQL real (409 sin altas), la precondición técnica de argumentos incoherentes y la regresión de alta, baja y reactivación. Verificar con `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`.
