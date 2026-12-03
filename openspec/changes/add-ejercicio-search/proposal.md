# Proposal

## Why

El catálogo aún carece de una consulta para encontrar y seleccionar ejercicios. Se entrega primero la consulta de HU 26, que también cubre la selección por nombre de HU 10 y sirve para armar planes y registrar entrenamientos.

## What Changes

- Listado de ejercicios vigentes con identificador, nombre, los nombres de categoría, material y unidad, descripción y acceso a la foto vigente cuando exista (HU 26, HU 10, RN-38 y RN-39).
- Búsqueda parcial por nombre, filtro por categoría y parámetros de paginación, todos opcionales. La respuesta inicial incluye hasta 10 ejercicios. Una búsqueda sin coincidencias devuelve una página vacía (HU 26).
- Acceso mediante el permiso de consulta de ejercicios del catálogo existente. Los roles que requieran la lectura para HU 1, HU 8, HU 10 y HU 26 reciben el permiso mediante la operación de asignación de permisos.

## Capabilities

### New Capabilities

- `ejercicios` — consulta y búsqueda del catálogo de ejercicios.

### Modified Capabilities

Ninguna.

## Impact

Afecta al submódulo Ejercicios, la composición del catálogo y la API HTTP. La consulta de fotos reutiliza los enlaces temporales de la infraestructura de almacenamiento existente. Al incorporar ese módulo, el arranque de la aplicación requerirá su configuración S3.

## Fuera de alcance

- Alta, edición y baja de ejercicios. Gestión de fotos y de los catálogos relacionados.
- Consulta de última carga de HU 10, que se especificará en Entrenamientos.
- Permisos de gestión del catálogo para el Profesor (D-01a y DW-13). El acceso previsto aquí es el de búsqueda y selección.
