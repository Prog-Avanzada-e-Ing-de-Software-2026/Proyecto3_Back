# Tasks

## 1. Dominio

- [x] 1.1 Expresar en `Alumno.puedeRegistrarEntrenamiento()` la elegibilidad del perfil. Probar alumno activo, alumno de baja y alumno activo sin profesor asignado (Autorizar el registro al alumno activo, [RN-28], [RN-34]).
- [x] 1.2 Implementar la construcción del agregado con el titular, el instante asignado y el plan vigente. Probar plan ausente, de otro alumno y fuera de vigencia (Asignar la fecha y el plan vigente al finalizar, [RN-16], [RN-17], [RN-18]).
- [x] 1.3 Aplicar en `Serie` las reglas de cantidad y peso. Probar límites de signo, valores fraccionarios en cantidad, peso omitido, nulo y cero (Validar las series y la composición del entrenamiento finalizado, [RN-22]).
- [x] 1.4 Conectar el validador de unicidad y completitud a la construcción del agregado. Probar ejercicio repetido, entrenamiento vacío, ejercicio sin series y un conjunto válido con ejercicios ajenos al plan (Registrar los ejercicios realizados sin duplicados y Validar las series y la composición del entrenamiento finalizado, [RN-16], [RN-21], [RN-23]).

## 2. Caso de uso y guardado

- [x] 2.1 Exponer desde `PlanesModule` la operación interna de resolución de vigencia que usa el puerto de Planes. Probar los límites inclusivos y un plan futuro con la fecha explícita (Asignar la fecha y el plan vigente al finalizar, [RN-16], [RN-17]).
- [x] 2.2 Extender el puerto existente y guardar el agregado completo mediante el repositorio de Entrenamiento en una transacción. Verificar el rango y la precisión de las columnas de serie antes de escribir. Probar el rechazo de valores fuera del esquema y que un fallo de escritura en un hijo deja las tres tablas sin filas del registro fallido (Validar las series y la composición del entrenamiento finalizado y Confirmar el registro y publicarlo en las consultas, HU 8).
- [x] 2.3 Componer `CreateEntrenamientoUseCase` con el DTO, las operaciones de Alumnos, Planes y Ejercicios y la factory. Probar el borde de medianoche argentina, la selección del plan al finalizar, la búsqueda de ejercicios por lote, el rechazo de faltantes y la auditoría del actor autenticado en las tres entidades (Autorizar el registro al alumno activo, Asignar la fecha y el plan vigente al finalizar, Registrar los ejercicios realizados sin duplicados y Confirmar el registro y publicarlo en las consultas, [RN-16], [RN-17], [RN-18], [RN-34]).

## 3. Contrato HTTP y flujo completo

- [x] 3.1 Exponer y documentar `POST /api/entrenamientos` en Swagger. Verificar el `201` con `id`, `fecha` y `plan`, y los errores `400`, `401`, `403`, `404` y `409`, incluido el rechazo de titular, fecha, plan, día o semana enviados en el JSON. Demostrar que un alumno con el permiso de creación puede registrar sin necesitar el permiso de consulta (requisitos de autorización, fecha y vigencia, ejercicios, series y confirmación de la HU 8).
- [x] 3.2 Verificar con el flujo de integración que las lecturas actuales ofrecen la guía, el catálogo con fotos y la última carga. Registrar ejercicios válidos de la guía y del catálogo y comprobar que historial, detalle y última carga reflejan el resultado final. Verificar que no se conservan día ni semana y que la API solo permite consultar el registro finalizado (Consultar las referencias para cargar un entrenamiento y Confirmar el registro y publicarlo en las consultas, HU 8, HU 9, HU 10, [RN-16], [RN-24]).
- [x] 3.3 Ejecutar `openspec validate register-entrenamiento --strict`, `yarn check:docs`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Confirmar trazabilidad de las pruebas a los requisitos de HU 8 y sus reglas.
