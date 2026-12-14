# Spec Delta

## Purpose

Permitir buscar y seleccionar ejercicios vigentes del catálogo para administrar ejercicios, armar planes y registrar entrenamientos.

## ADDED Requirements

### Requirement: Consultar los datos de ejercicios vigentes

El sistema SHALL devolver únicamente ejercicios vigentes en `GET /api/ejercicios`, con identificador, nombre, categoría, material, unidad y descripción. Los campos `categoria`, `material` y `unidad` SHALL contener únicamente el nombre de la referencia como texto cuando esté presente. Cuando haya foto, la respuesta MUST proporcionar un enlace para ver la foto vigente. Los datos opcionales ausentes se representan con `null` (HU 26, RN-38 y RN-39).

#### Scenario: Datos de ejercicios con y sin opcionales

- **GIVEN** un ejercicio con material, descripción y foto y otro sin esos datos
- **WHEN** una persona autorizada consulta el catálogo
- **THEN** recibe los nombres de categoría y unidad de ambos ejercicios como texto, el nombre del material y un enlace a la foto del primero, y `null` en `material`, `descripcion` y `foto` del segundo

#### Scenario: Ejercicio dado de baja

- **GIVEN** un ejercicio dado de baja que coincide con la búsqueda
- **WHEN** se ejecuta la consulta habitual del catálogo
- **THEN** el ejercicio queda fuera de los resultados y del cálculo de páginas

### Requirement: Buscar por nombre y filtrar por categoría

El sistema SHALL aceptar `nombre` y `categoriaId` como filtros opcionales e independientes. El nombre se busca por coincidencia parcial, ignorando mayúsculas, diacríticos y espacios exteriores. Si se indican ambos filtros, el ejercicio MUST cumplir ambos. Un nombre vacío se trata como omitido (HU 26 y HU 10).

#### Scenario: Buscar dentro de una categoría

- **GIVEN** ejercicios llamados «Extensión de piernas» y «Extensión de espalda» en categorías distintas
- **WHEN** se busca « EXTENSION » con el identificador de la primera categoría
- **THEN** la respuesta incluye únicamente «Extensión de piernas»

#### Scenario: Filtrar por un solo criterio

- **GIVEN** ejercicios de distintos nombres y categorías
- **WHEN** la consulta indica únicamente el nombre o únicamente la categoría
- **THEN** la respuesta incluye los ejercicios que cumplen el filtro enviado

### Requirement: Paginar e informar resultados vacíos

El sistema SHALL aceptar `page` y `limit` como parámetros opcionales con valores iniciales 1 y 10. La respuesta SHALL incluir `items`, `page`, `limit` y `totalPages`. El orden MUST ser estable por nombre ascendente y, ante empate, por identificador ascendente (HU 26).

#### Scenario: Listado sin parámetros y navegación

- **GIVEN** 12 ejercicios vigentes
- **WHEN** se consulta el listado sin parámetros y luego con `page=2`
- **THEN** la primera página contiene 10 ejercicios y la segunda los 2 restantes, sin repetir resultados, con `totalPages: 2`

#### Scenario: Búsqueda sin coincidencias

- **GIVEN** un nombre para el que no hay ejercicios vigentes
- **WHEN** se consulta por ese nombre
- **THEN** la API responde `200` con `items: []` y `totalPages: 0`, de modo que la interfaz puede mostrar que no hay resultados

### Requirement: Validar entrada y acceso a la consulta

La operación SHALL exigir una sesión vigente y el permiso `ejercicio:consultar`. El identificador de categoría y la página MUST ser enteros positivos, y el límite MUST ser un entero entre 1 y 100 (HU 26, HU 1, HU 8, HU 10 y RN-34).

#### Scenario: Entrada inválida

- **GIVEN** una persona con permiso de consulta
- **WHEN** envía `categoriaId=0`, `page=0` o `limit=101`
- **THEN** la API responde `400`

#### Scenario: Acceso sin permiso

- **GIVEN** una sesión vigente cuyo usuario carece del permiso de consulta
- **WHEN** solicita el listado
- **THEN** la API responde `403`
