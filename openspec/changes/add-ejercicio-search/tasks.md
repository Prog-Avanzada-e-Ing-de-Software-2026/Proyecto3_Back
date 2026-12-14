# Tasks

## 1. Lectura del catálogo

- [ ] 1.1 Implementar el DTO de entrada, la factory, el Query Object de criterios, el caso de uso, el DTO de salida, el mapper y el repositorio paginado con el helper común de coincidencia parcial. Verificar los requisitos de datos, filtros y paginación con los casos de integración PostgreSQL CAT-EJERCICIO-01 a 04 y CAT-EJERCICIO-10.
- [x] 1.2 Resolver desde el caso de uso la URL de la foto mediante el servicio de almacenamiento e incluirla en el DTO de salida. Verificar CAT-EJERCICIO-07 con dobles del repositorio y del almacenamiento, y CAT-EJERCICIO-01 con la descarga de la foto desde S3Mock. Documentar la configuración de almacenamiento para la API.

## 2. Acceso HTTP

- [ ] 2.1 Reutilizar el permiso `ejercicio:consultar` y documentar su asignación mediante el catálogo de roles. Verificar el permiso efectivo con los escenarios de acceso HTTP.
- [ ] 2.2 Conectar los módulos, publicar y documentar `GET /api/ejercicios` en Swagger. Verificar con Nest inicializado el resultado exitoso de CAT-EJERCICIO-01, las entradas inválidas de CAT-EJERCICIO-05 y los rechazos de CAT-EJERCICIO-06. Ejecutar los casos PostgreSQL a través del endpoint cuando el arnés lo permita.

## 3. Verificación integrada

- [ ] 3.1 Ejecutar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate add-ejercicio-search --strict`. Registrar los resultados por escenario. Los casos de sistema CAT-EJERCICIO-08 y CAT-EJERCICIO-09 se ejecutan al integrar el frontend que consuma la ruta.

## Casos de prueba propuestos

Módulo Ejercicios. Feature de consulta del catálogo. Los identificadores son provisionales. La evidencia de ejecución figura al final del documento.

| Identificador | Scenario | Flujo | HU asociadas y reglas | Tipo de prueba |
| --- | --- | --- | --- | --- |
| CAT-EJERCICIO-01 | Consultar los datos de ejercicios con y sin campos opcionales | **Given** ejercicios vigentes con y sin material, descripción y foto. **When** se consulta el catálogo. **Then** se reciben ambos ejercicios con los nombres de categoría y unidad como texto, el nombre del material como texto y la URL de la foto cuando existen, y `null` para los opcionales ausentes. | HU 26, RN-38, RN-39 | Integración HTTP con PostgreSQL y S3Mock, y unitaria del caso de uso |
| CAT-EJERCICIO-02 | Buscar por nombre, filtrar por categoría y combinar ambos filtros | **Given** «Extensión de piernas» y «Sentadilla» en la categoría A, y «Extensión de espalda» en la categoría B. **When** se busca por ` EXtension `, por la categoría A y por ambos filtros en consultas separadas. **Then** se devuelven ambas extensiones, los dos ejercicios de A y solo «Extensión de piernas», respectivamente. | HU 26, HU 10, HU 8, HU 1 | Integración con PostgreSQL |
| CAT-EJERCICIO-03 | Paginar los ejercicios vigentes de a diez | **Given** 12 ejercicios vigentes y uno dado de baja. **When** se consulta sin parámetros y luego con `page=2`. **Then** se reciben 10 y 2 resultados ordenados, sin repetición, con `totalPages: 2` y sin el ejercicio dado de baja. | HU 26 | Integración con PostgreSQL |
| CAT-EJERCICIO-04 | Devolver una página vacía cuando no hay coincidencias | **Given** que ningún ejercicio vigente coincide con el nombre buscado. **When** se ejecuta la búsqueda. **Then** se recibe `200`, `items: []` y `totalPages: 0`. | HU 26 | Integración con PostgreSQL |
| CAT-EJERCICIO-05 | Rechazar parámetros de consulta inválidos | **Given** un usuario con permiso. **When** solicita el listado con uno de los parámetros inválidos del Scenario Outline. **Then** recibe `400` con el campo inválido. **Examples** `categoriaId=0`, `page=0`, `nombreEjercicio=press banca`. La variante solicitada `nombre=0` queda pendiente de una decisión de contrato, dado que HTTP entrega `0` como texto y la API lo acepta como término de búsqueda. | HU 26 | Integración HTTP |
| CAT-EJERCICIO-06 | Restringir la consulta a sesiones con permiso | **Given** una sesión ausente o una sesión vigente sin permiso. **When** se solicita el catálogo. **Then** se recibe `401` o `403`, respectivamente. | HU 26, RN-34 | Integración HTTP |
| CAT-EJERCICIO-07 | Resolver fotos al construir el DTO de salida | **Given** que el repositorio devuelve un ejercicio con clave de foto, otro sin foto y el total filtrado, y el almacenamiento devuelve una URL para esa clave. **When** se ejecuta el caso de uso. **Then** el almacenamiento recibe únicamente la clave presente y el DTO devuelve la URL en el ejercicio correspondiente y `foto: null` en el otro. La página se compone con el total filtrado y la paginación solicitada. | HU 26, RN-39 | Unitaria del caso de uso con dobles de sus puertos |
| CAT-EJERCICIO-08 | Buscar al presionar Enter e informar ausencia de coincidencias | **Given** el listado disponible en la interfaz. **When** se escribe un nombre sin coincidencias. **Then** la interfaz espera antes de enviar la búsqueda. **When** se presiona Enter. **Then** la interfaz envía la búsqueda y muestra que no hay ejercicios para ese nombre. | HU 26, aclaración general de búsquedas por nombre | Sistema manual, al integrar frontend |
| CAT-EJERCICIO-09 | Encontrar un ejercicio y ver sus datos desde el catálogo | **Given** «Extensión de piernas» con descripción y foto en la categoría A y «Extensión de espalda» en la categoría B. **When** se selecciona A en la interfaz, se escribe `extension` y se presiona Enter. **Then** aparece únicamente «Extensión de piernas» y su descripción y foto pueden verse desde el catálogo. | HU 26, RN-39 | Sistema manual, al integrar frontend |
| CAT-EJERCICIO-10 | Consultar todos los ejercicios vigentes sin filtros | **Given** ejercicios vigentes con nombres y categorías distintos, un ejercicio dado de baja y menos de diez ejercicios vigentes en total. **When** se solicita el listado sin nombre ni categoría. **Then** la página contiene todos los ejercicios vigentes de ambas categorías y excluye el dado de baja. | HU 26 | Integración con PostgreSQL |

## Verification evidence

- Código de producción implementado, incluida la proyección de categoría, material y unidad como nombres de texto.
- Pasaron el build, el typecheck, el lint, la comprobación de referencias y la validación estricta del cambio.
- Verificación HTTP manual aprobada con la API compilada y PostgreSQL 18 temporal, antes de retirar la asignación automática del permiso. Se comprobó acceso con sesión, listado sin filtros con los tres ejercicios vigentes de dos categorías, exclusión del ejercicio dado de baja, filtros combinados, URL firmada, respuesta vacía y rechazo de un identificador de categoría inválido.
- Con el seed original, pasaron las 391 pruebas existentes de la suite general y las 57 e2e. Las suites usaron PostgreSQL 18 temporal y configuración de almacenamiento ficticia.
- Pasaron 9 pruebas HTTP en `test/integration/ejercicios.integracion.ts` con PostgreSQL 18 y S3Mock, y 2 unitarias del caso de uso. La integración de CAT-EJERCICIO-01 descargó el PNG por la URL de la API y verificó su tipo de contenido y sus bytes. CAT-EJERCICIO-05 cubrió `categoriaId=0`, `page=0` y el parámetro desconocido `nombreEjercicio`. La expectativa de `400` para `nombre=0` queda pendiente de una decisión de contrato.
- La suite general pasó con 402 pruebas en 54 archivos después de incorporar las suites de Ejercicios.
