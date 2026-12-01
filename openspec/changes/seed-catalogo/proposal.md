# Proposal

## Why

El catálogo necesita datos iniciales para preparar planes y entrenamientos sin cargar manualmente cada opción. Se solicita reutilizar una selección de exercises-dataset, traducida al español, y guardar sus fotos en el bucket S3 ya configurado.

## What Changes

- Agregar seeds independientes para categorías de ejercicio, materiales, unidades, objetivos de plan y ejercicios, y un seed compuesto que los ejecute en orden.
- Conservar `yarn db:seed <nombre>`, la inicialización de Nest y el contexto de MikroORM actuales.
- Aplicar la excepción autorizada por el usuario: estos nuevos seeds acceden directamente a MikroORM, sin casos de uso ni puertos de persistencia. No cambia el diseño de las operaciones normales ni de los seeds de identidad.
- Cargar datos en español y un subconjunto revisado del dataset; la cantidad propuesta es 30 ejercicios, no la totalidad.
- Subir fotos mediante el almacenamiento común existente y persistir su clave en `Ejercicio.foto`, no una URL temporal.
- Mantener idempotencia, relaciones válidas y auditoría con un administrador existente, sin sobrescribir datos existentes.

## Capabilities

### New Capabilities

- `catalogo-inicial`: carga inicial repetible de los cinco catálogos y de las fotos de la selección de ejercicios. No define sus ABM.

### Modified Capabilities

Ninguna. Se consume `object-storage`, definido en `add-common-object-storage`, sin modificar su contrato.

## Impact

`src/seeder/`, registro de seeds, datos de carga, documentación operativa y pruebas de integración. Se reutilizan las entidades existentes y `ObjectStorageModule`; no se prevén migraciones ni dependencias nuevas. Trazabilidad: HU 2 y HU 26–29; RN-39 para la foto opcional. Esta carga no entrega los endpoints ni demuestra el cumplimiento completo de esas historias.

## Fuera de alcance

CRUD HTTP, permisos nuevos, cambios del modelo, GIF, importación de los 1.324 ejercicios, sincronización automática con GitHub, reemplazo de fotos existentes, creación o cambios de política del bucket y ejecución contra servicios remotos durante la planificación.

## Supuestos y aprobación

- Se propone una selección de 30 ejercicios con nombres traducidos e instrucciones españolas del dataset; el manifiesto concreto se revisará durante la implementación.
- El bucket se obtiene de la configuración S3 existente; su identidad y la credencial autorizada se confirman antes de una ejecución remota.
- El usuario desea usar las fotos. Eso no verifica derechos de uso: `LICENSE` y `NOTICE.md` del origen excluyen los medios de MIT y remiten a Gym visual; no se afirma una exención académica.
- La propuesta requiere aprobación explícita antes de escribir código de producción.
