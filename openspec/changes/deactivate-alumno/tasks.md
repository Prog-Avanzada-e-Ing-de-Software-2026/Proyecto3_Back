# Tasks

## 1. Comando y escritura conjunta

- [x] 1.1 Especificar en pruebas unitarias y construir `DeactivateAlumnoUseCase` con una operación de escritura en el repositorio de Alumno: reutilizar `Alumno.darDeBaja()`, resolver el Usuario por el módulo dueño y completar la auditoría de ambos con el mismo actor e instante. Verificar que un Alumno inexistente o ya dado de baja no invoque el puerto de escritura. (Resultado HTTP y Baja conjunta y auditada; HU 20, RN-34)
- [x] 1.2 Implementar la escritura transaccional en el repositorio de Alumno, sin conservar el adaptador separado. Verificar contra PostgreSQL real que ambas bajas se guardan sin modificar los datos de alta, asignación, planes o entrenamientos; que un fallo de la segunda escritura revierte la primera; y que dos solicitudes concurrentes producen una sola baja exitosa y conservan su auditoría. (Baja conjunta y Conservación de historial y acceso; HU 20, RN-29, RN-34)
- [x] 1.3 Excluir solo a `Alumno` del filtro global `bajaLogica` y filtrar por `activo = true` en sus lecturas de perfiles activos. Verificar el alcance del filtro, las búsquedas y listados habituales y las lecturas que incluyen bajas, incluidas las relaciones afectadas. Comprobar que `Profesor` y `Usuario` conservan su filtro actual, sin modificar el esquema ni la auditoría. (Exclusión de registros dados de baja; HU 20, HU 22, RN-29, RN-35)

## 2. Endpoint y regresiones de acceso

- [x] 2.1 Agregar `DELETE /api/alumnos/:id` al controller y documentarlo en Swagger, incluidos permiso, parámetro, `204` sin cuerpo y errores. Verificar vía HTTP los estados `204`, `400`, `401`, `403`, `404` y `409`, los códigos del spec y que la auditoría use el actor autenticado, no un dato del cliente. Preparar el permiso en los datos de prueba sin modificar el seed productivo. (Autorización y Resultado HTTP; HU 20)
- [x] 2.2 Probar el flujo completo con el Alumno dado de baja por el comando y PostgreSQL real: el login, refresh y acceso con sesión anterior rechazan al Alumno; el Profesor activo asignado conserva acceso a los planes y entrenamientos existentes. Para completar la verificación positiva de historial y detalle, la corrección de la PR #26 debe estar disponible en la rama de prueba. (Conservación de historial y acceso; HU 14, HU 20, HU 22, RN-29, RN-34, RN-35)

## 3. Verificación integral

- [x] 3.1 Ejecutar `openspec validate deactivate-alumno --strict`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Comprobar que ningún escenario del delta queda sin evidencia y que la HU 20 no modifica el seed ni los contratos de autenticación y no agrega migraciones.

## Workflow follow-up

- Implementar solo tras la aprobación explícita de la propuesta, en la rama existente `feature/baja-alumno-profesor`, según la indicación expresa para este cambio; no crear otra rama.
- Archivar solo tras la verificación y aprobación previstas por el flujo OpenSpec.


## 4. Regresiones del refactor

- [x] 4.1 Comprobar la cuenta ausente y la baja ganadora entre la lectura del Alumno y la de su Usuario. Con PostgreSQL y contextos separados, verificar que la baja no pierda una edición concurrente ajena a los campos de salida. (HU 20, RN-34)
