# Tasks

## 1. Dominio de Seguimiento

- [x] 1.1 Resolver períodos e intervalos del calendario argentino. Probar extremos independientes, fin de mes, año bisiesto, domingo y lunes, período invertido e intervalos parciales (Acotar el período y seleccionar el agrupamiento, HU 11 y 13, RN-40).
- [x] 1.2 Calcular asistencias. Probar dos sesiones el mismo día, fechas ordenadas y conteos semanales y mensuales con ceros (Consultar asistencias, HU 11).
- [x] 1.3 Implementar el selector compartido y verificar pesos mixtos, cero, ausentes, prioridad de cantidad y desempate por antigüedad (Elegir la mejor serie del ejercicio, HU 12 y 13, RN-41).
- [x] 1.4 Calcular la evolución por entrenamiento y por intervalos. Verificar los tres modos, períodos vacíos, orden y fecha real de cada mejor serie (Consultar la evolución del ejercicio, HU 13, RN-40 a RN-42).
- [x] 1.5 Calcular extremos y diferencias. Probar un pico intermedio, diferencias negativas, peso ausente, una sesión y ninguna, en los tres modos (Comparar los extremos de la evolución, HU 13).

## 2. Lecturas de Entrenamientos

- [x] 2.1 Ampliar el repositorio y exportar el caso de uso de fechas. Comprobar con PostgreSQL límites argentinos, titular y bajas (Consultar asistencias, HU 11).
- [x] 2.2 Proyectar las series y exportar el caso de uso por alumno y ejercicio. Verificar en PostgreSQL historial completo, rango opcional, exclusión de bajas y aislamiento por alumno y ejercicio (Consultar el récord histórico y Consultar la evolución del ejercicio, HU 12 y 13).

## 3. Consultas y presentación

- [x] 3.1 Registrar SeguimientoModule, sus tres casos de uso y las dependencias exportadas. Probar con dobles que cada operación autoriza mediante el colaborador compartido, que consulta puedeSerConsultadoPor y rechaza el acceso ajeno antes de leer el catálogo o historial (Autorizar el seguimiento del alumno, HU 11 a 13, RN-34 y RN-35).
- [x] 3.2 Integrar los DTOs de ruta y filtros, las tres interfaces Query y sus factories en presentación. Verificar conversión, agrupamiento omitido, identificadores inválidos y errores 400 (Autorizar el seguimiento del alumno y Acotar el período y seleccionar el agrupamiento).
- [x] 3.3 Exponer y documentar asistencias en Swagger. Verificar por HTTP fechas, conteos opcionales e intervalos vacíos (Consultar asistencias, HU 11).
- [x] 3.4 Resolver el ejercicio mediante Ejercicios y exponer el récord con Swagger. Probar por HTTP una mejor serie de un plan anterior, ejercicio no disponible y récord nulo (Consultar el récord histórico, HU 12).
- [x] 3.5 Exponer evolución y documentarla en Swagger. Verificar por HTTP el ejercicio elegido, el período de seis meses por defecto, los tres modos, la variación independiente del agrupamiento y el resultado vacío (Consultar la evolución del ejercicio y Comparar los extremos de la evolución, HU 13).
- [x] 3.6 Verificar por HTTP en las tres rutas sesión ausente, perfil inhabilitado, titular, profesor asignado incluso durante la baja del titular, actor ajeno y titular inexistente (Autorizar el seguimiento del alumno, HU 11 a 13).

## 4. Verificación

- [x] 4.1 Registrar evidencia de los escenarios de HU 11 a 13 y verificar cobertura de Seguimiento según el acuerdo de pruebas. Ejecutar yarn typecheck, yarn lint, yarn test, yarn test:e2e, yarn test:cov, yarn check:docs y openspec validate add-seguimiento --strict.

## Evidencia de verificación

- `src/modules/seguimiento/domain/services/seguimiento.spec.ts` cubre los extremos independientes, el calendario argentino, semanas y meses con cero asistencias, prioridades de la mejor serie, desempates y variación con cero, una o varias sesiones.
- `src/modules/seguimiento/application/use-cases/seguimiento.spec.ts` verifica que las tres consultas rechazan al actor ajeno antes de acceder al catálogo o al historial.
- `test/integration/entrenamientos.spec.ts` verifica las rutas con PostgreSQL real. Incluye pertenencia y baja del titular, parámetros y estados HTTP, bajas en los tres niveles del entrenamiento, rangos inclusivos, récord de un plan anterior, seis meses por defecto, agrupamiento y variación.
- Tras convertir los servicios de dominio en clases con métodos estáticos, pasaron las 94 pruebas de Seguimiento e integración de Entrenamientos. Seguimiento alcanzó 100 % de líneas, 99,37 % de sentencias y 95,94 % de ramas.
- Antes de la refactorización pasaron las 107 pruebas e2e.
- La suite general pasó 1064 pruebas en 120 archivos. También pasaron el chequeo de tipos, la verificación de referencias y la validación estricta de OpenSpec. El lint finalizó con 19 advertencias en archivos ajenos al cambio.

## 5. Refinamiento de HU 13 y RN-42

- [x] 5.1 Sincronizar HU 13 y RN-42 con la selección por entrenamiento e intervalo y la presentación de ambos extremos.
- [x] 5.2 Incluir intervalo calendario recortado al filtro en cada punto agrupado. Probar semana entre dos meses, mes parcial, períodos vacíos, orden cronológico y ausencia del campo sin agrupamiento.
- [x] 5.3 Retirar el cálculo y el campo variacion de la respuesta y de Swagger. Probar cero, uno y varios entrenamientos y extremos independientes del punto ganador.
- [x] 5.4 Verificar el contrato por HTTP con PostgreSQL, las suites del repositorio y la validación estricta.

## 6. Desacoplamiento y lenguaje ubicuo

- [x] 6.1 Definir SerieParaSeguimiento en el dominio consumidor y retirar la dependencia del caso de uso externo de los servicios y mapper. Preservar selección y agrupamiento. Verificar con typecheck y pruebas de HU 12, HU 13 y RN-41.
- [x] 6.2 Unificar la terminología como mejor serie en código, Swagger, documentación vigente y artefactos del cambio. Comprobar el contrato HTTP con las pruebas de integración de HU 12 y HU 13.
- [x] 6.3 Validar OpenSpec en modo estricto y ejecutar tipos, lint, documentación y pruebas correspondientes.

### Evidencia del desacoplamiento

Pasaron typecheck, build, check:docs, formato y la validación estricta de add-seguimiento. Lint finalizó con 19 advertencias en archivos ajenos al ajuste. Las 107 pruebas e2e pasaron. La suite general se interrumpió a pedido del usuario antes de obtener un resultado final. La compatibilidad de SerieRegistrada con SerieParaSeguimiento se verificó mediante typecheck.

## 7. Correcciones aprobadas de revisión

- [x] 7.1 Exigir entrenamiento:consultar en el controller y documentar el rechazo por ausencia del permiso. Probar en las tres rutas que retirar y restituir el permiso del Alumno o Profesor modifica el acceso con la misma sesión (Autorizar el seguimiento del alumno, HU 11–13, RN-34).
- [x] 7.2 Compartir la resolución del actor, titular y error de autorización en AuthorizeSeguimientoService. Conservar puedeSerConsultadoPor en Alumno y verificar el rechazo previo a consultar catálogo o historial (Autorizar el seguimiento del alumno, RN-35).
- [x] 7.3 Completar typecheck, lint, referencias documentales, suite general, e2e y validación estricta del cambio.

### Evidencia de revisión

RED observado en PostgreSQL: retirar el permiso de Alex o Juan devolvía 200 en lugar de 403. Tras la corrección pasaron 340 pruebas focalizadas de Seguimiento e integración de Entrenamientos, incluidas las regresiones de retirada y restitución; también pasaron las 107 e2e, typecheck, lint con las 19 advertencias ajenas al ajuste, referencias documentales y validación estricta. La suite general aprobó 1314 pruebas en 125 archivos.
