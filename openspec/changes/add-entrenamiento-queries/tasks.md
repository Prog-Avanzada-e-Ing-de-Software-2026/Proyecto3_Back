# Tasks

## 1. Identidad y alcance de acceso

- [x] 1.1 Implementar la resolución del Alumno activo por Usuario y exponer `GET /api/alumnos/me`. Verificar el requisito «Consultar el perfil propio de Alumno» con integración HTTP mínima para perfil con y sin asignación y para una sesión sin acceso. La consulta de perfil queda como paso del caso de sistema de historial.
- [x] 1.2 Implementar el método único de pertenencia en el dominio de Entrenamientos. Verificar la autorización del Alumno dueño y el rechazo del Alumno ajeno en pruebas del comportamiento del validador. Verificar también por HTTP que el Profesor asignado puede listar y abrir el detalle, y que recibe 403 para alumnos ajenos.

## 2. Historial y detalle autorizados

- [x] 2.1 Incorporar el DTO común y la factory del historial con paginación y rango inclusivo de Argentina. Verificar los requisitos de fechas y entrada con límites de día, rango de un solo extremo, fechas inválidas y rango invertido.
- [x] 2.2 Implementar y documentar el listado de historial con validación de perfil, permiso efectivo, pertenencia y baja lógica. Verificar por HTTP con PostgreSQL la página inicial, el orden, el rango, el listado vacío, la cuenta sin profesor y las respuestas `401`, `403` y `400` pertinentes.
- [x] 2.3 Implementar y documentar el detalle. Verificar con PostgreSQL las proyecciones de fecha, plan, comentario, ejercicios y series. Comprobar el `403` para un entrenamiento ajeno y el `404` para uno inexistente.
- [x] 2.4 Incorporar el colaborador común de fotos y conectar el detalle y el catálogo. Verificar que ambos devuelvan la URL de la clave vigente y `null` sin foto. Reutilizar el arnés de S3Mock del catálogo en la integración de foto.

## 3. Última carga

- [x] 3.1 Implementar y documentar la lectura de disponibilidad del ejercicio y la ruta de última carga. Verificar por HTTP el entrenamiento más reciente que contiene el ejercicio, todas sus series y pesos, el aislamiento por alumno, la ausencia de carga para un ejercicio vigente y el `404` para un ejercicio no disponible.

## 4. Verificación integrada

- [x] 4.1 Documentar la asignación del permiso por rol y ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate add-entrenamiento-queries --strict`. Registrar evidencia de los escenarios verificados.

## Evidencia

- `test/integration/entrenamientos.spec.ts` comprueba por HTTP con PostgreSQL el perfil, el historial y detalle para Alumno y Profesor asignado, la exclusión de bajas y la última carga propia.
- `consulta-entrenamientos.validator.spec.ts` verifica la pertenencia.
- Las suites de Entrenamientos y Ejercicios verifican con S3Mock que se puede descargar la foto desde la URL firmada y que un ejercicio sin foto devuelve `null`.
- `test/app.e2e-spec.ts` verifica la composición de las rutas y la sesión obligatoria.
- El README documenta la asignación del permiso.
- Las pruebas de integración y unitarias usan los identificadores `ENTR-HIST-01` a `ENTR-HIST-09` y `ENTR-ULTCARG-1` a `ENTR-ULTCARG-5` del listado de casos actualizado. La selección visual de alumnos y los estados de interfaz se comprueban manualmente en el frontend.
- Verificación: 470 pruebas de `yarn test` y 61 e2e en verde. La suite de integración de Entrenamientos pasó sus 47 pruebas contra PostgreSQL 18 y S3Mock. Tipos, lint, referencias de documentación y OpenSpec estricto en verde.
