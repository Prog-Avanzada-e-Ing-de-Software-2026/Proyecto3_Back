# Datos iniciales del catálogo

Selección de 30 ejercicios de [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset/tree/7455efae41b330c265e7cd4b78dfa848e7ce5ebd), revisión `7455efae41b330c265e7cd4b78dfa848e7ce5ebd`.

Los identificadores `origenId` conservan la referencia del dataset. Los nombres fueron traducidos y las descripciones provienen de `instructions.es`; categorías y unidades fueron revisadas localmente. Los objetivos de plan y las definiciones de los catálogos son datos propios de esta carga. Cada miniatura conserva sus bytes originales; `sha256` permite verificar su integridad.

Los archivos `images/<id>.jpg` corresponden al campo `image` de esa revisión. Se omiten los GIF. Las miniaturas tienen resolución 180×180.

## Licencias y atribución

Datos e instrucciones: MIT, © 2026 Hasan Emir Yıldırım; ver DATASET-LICENSE.

Imágenes: © Gym visual — https://gymvisual.com/. No están cubiertas por MIT; ver DATASET-NOTICE.md y la excepción de medios en DATASET-LICENSE. Conservar estos avisos no sustituye los permisos del titular. No se declara una exención por uso académico.

## Almacenamiento

El seed sube cada imagen nueva a `ejercicios/seed/<id>.jpg` y guarda la clave, no una URL firmada. El prefijo se reserva para estos datos. No ejecutar cargas simultáneas. La carga no elimina objetos automáticamente.
