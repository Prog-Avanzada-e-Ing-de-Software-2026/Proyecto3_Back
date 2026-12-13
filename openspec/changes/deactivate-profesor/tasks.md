# Tasks

## 1. Dominio y persistencia

- [x] 1.1 Excluir a Profesor de `bajaLogica` en la configuración de producción y pruebas. Mantener las lecturas activas por `activo` y agregar la lectura por ID que incluye bajas. Probar que un Profesor dado de baja no aparece como activo, que la lectura explícita lo encuentra incluso con la cuenta dada de baja y que el filtro de Usuario sigue vigente. (Baja administrativa de Profesor; HU 21, RN-34)
- [x] 1.2 Implementar el caso de uso, el servicio de dominio y la operación transaccional del repositorio de Profesor para la baja del perfil y de su cuenta, y para la desasignación de todos sus alumnos. Verificar contra PostgreSQL real el actor e instante compartidos, los campos de auditoría, la preservación del estado y la auditoría de baja de alumnos activos e inactivos, y que no se alteran alumnos ajenos. Forzar un fallo de escritura para probar rollback y ejecutar dos bajas concurrentes para comprobar el conflicto sin sobrescritura. (Baja conjunta de Profesor, cuenta y asignaciones; HU 21, RN-27, RN-34)
- [x] 1.3 Verificar con los flujos existentes que un Alumno activo desasignado conserva su plan, historial y autoría, y puede consultar su propio plan y entrenar. Corregir solo regresiones derivadas de la baja o de los filtros de Profesor, sin cambiar reglas ajenas. (Continuidad de los alumnos e historial tras la baja de Profesor; HU 21, RN-27, RN-28, RN-35)

## 2. HTTP y acceso

- [x] 2.1 Exponer y documentar `DELETE /api/profesores/:id` sin cuerpo de solicitud. Probar una baja con `204` sin contenido, errores `400`, `401`, `403`, `404` y `409`, y que el actor de auditoría proviene de la sesión. Usar `profesor:eliminar` sin cambios de catálogo, seed, roles ni asignaciones predeterminadas. (Baja administrativa de Profesor; HU 21)
- [x] 2.2 Probar que, después de la baja, el Profesor no puede iniciar sesión, renovar una sesión ni utilizar una sesión anterior para acceder a una ruta protegida. (Baja conjunta de Profesor, cuenta y asignaciones; HU 21, RN-34)

## 3. Verificación del cambio

- [x] 3.1 Ejecutar `openspec validate deactivate-profesor --strict`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Revisar el alcance: un solo endpoint, sin cambios de esquema ni de seed y sin resolver el conteo de confirmación aplazado. (Todos los requisitos del delta; HU 21)


## 4. Regresiones del refactor

- [x] 4.1 Comprobar la cuenta ausente y la baja ganadora entre lecturas. Cambiar el conjunto de alumnos antes de la escritura y verificar el reintento, la asignación de quien pasó a otro profesor y la desasignación de quien acaba de ingresar. Probar contra PostgreSQL la carrera de baja con el seed de alumnos. (HU 21, RN-26, RN-27, RN-34)
