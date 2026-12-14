# Design

## Context

Ver `proposal.md` para motivación y alcance. `foto` es texto nullable y permanece sin modificaciones. `dotenv` ya existe; los paquetes S3 no están instalados. El SDK se encapsula en infraestructura, conforme a AGENTS.md §5. La infraestructura común es una capacidad técnica explícitamente solicitada, no un nuevo módulo de negocio ni una abstracción preventiva del catálogo.

RN-39 y HU 26 describen la foto opcional y su gestión futura. Este cambio solo habilita infraestructura: no demuestra ni implementa esos criterios de aceptación. Los requisitos de `object-storage` son técnicos y no alteran esas reglas.

## Goals / Non-Goals

**Goals:** ofrecer configuración y tres operaciones técnicas reutilizables mediante inyección explícita; mantener aislados el SDK, los secretos y los fallos del proveedor.

**Non-Goals:** los indicados en `proposal.md`, especialmente consumidores de aplicación y cambios del modelo. No se decide aquí si las fotos de negocio tendrán acceso público o privado; firmar lecturas es compatible con un bucket privado sin modificar su política.

## Decisions

### 1. Configuración acotada y sin valores implícitos

Usar las cuatro variables exactas del snippet del usuario y `S3_BUCKET`. Validarlas cuando se importe el módulo de almacenamiento, no al importar archivos ni arrancar la aplicación actual. Reutilizar la carga existente de `dotenv`; no agregar un framework de configuración para cinco valores.

La región se toma del entorno: `us-east-1` es el ejemplo provisto por la consola del usuario, no un valor por defecto. El bucket `assets` también es un ejemplo, no se crea automáticamente. La configuración del endpoint y credenciales se pasa explícitamente al cliente tras validarse para evitar que una configuración incompleta use credenciales o destinos ambientales alternativos.

Alternativa descartada: inicialización global con validación obligatoria en AppModule. Introduciría una dependencia operativa sin consumidores actuales.

### 2. Contrato y módulo importable en common

Contrato `IObjectStorage` y token en `src/common/application/storage/object-storage.interface.ts`, sin importar el SDK. Operaciones propuestas: `upload({ key, body, contentType }): Promise<string>`, `delete(key): Promise<void>` y `getReadUrl(key, expiresIn): Promise<string>`. `body` es `Uint8Array`; no se incorporan DTOs ni entidades. El contrato es un puerto de integración externa justificado por el proveedor y su aislamiento en pruebas.

Adaptador, configuración y `ObjectStorageModule` en `src/common/infrastructure/storage/`. Una instancia de `S3Client` por módulo; el módulo exporta el token del contrato y no usa `@Global()`. No importar el módulo en AppModule ni agregar consumidores ficticios: pruebas con un módulo NestJS mínimo demuestran su composición.

Alternativas descartadas: instanciar S3 en cada futuro caso de uso, exponer el cliente como contrato o colocar el almacenamiento dentro de Ejercicio. Acoplan al SDK o al primer consumidor una integración explícitamente común. No se agrega una segunda capa que solo reenvíe métodos.

### 3. Adaptador S3 y operaciones mínimas

Instalar con Yarn `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner`. Configurar endpoint, región, credenciales y `forcePathStyle: true`. Usar `PutObjectCommand`, `DeleteObjectCommand` y `getSignedUrl` con `GetObjectCommand` respectivamente. No ofrecer URLs firmadas de subida ni un método de descarga: no son necesarios para el alcance solicitado.

La vigencia de lectura es explícita; validar el intervalo de SigV4 antes de firmar. No comprobar existencia para firmar. El tipo de contenido lo proporciona el consumidor; límites de tamaño, inspección de bytes y formatos permitidos pertenecen al futuro flujo de imágenes.

No aplicar opciones adicionales para subidas firmadas, como ajustes de checksum para presigned PUT: aquí solo se firman lecturas y se suben bytes conocidos desde el backend.

Referencias: [Neon S3 compatibility](https://neon.com/docs/storage/s3-compatibility), [Objects](https://neon.com/docs/storage/objects), [Authentication](https://neon.com/docs/storage/authentication).

### 4. Fallos técnicos sin HTTP

Error común en `common/application/storage/`, con operación y `cause`; el adaptador captura solo para traducir fallos del SDK o firmador. No retorna valores vacíos, no registra secretos y no incorpora mapeo HTTP a este cambio. La causa es interna y nunca se debe serializar indiscriminadamente por un consumidor futuro.

Alternativa descartada: propagar excepciones AWS al contrato o traducirlas aquí a HttpException, que acoplaría infraestructura al transporte.

## Risks / Trade-offs

- SDK compatible no garantiza todas las operaciones S3 → limitarse a las tres operaciones indicadas y no prometer una validación real de Neon mediante dobles.
- Credenciales o enlaces filtrados → no incluirlos en errores propios, logs ni documentación; usar valores ficticios en pruebas.
- Bucket incorrecto o inexistente → configurar explícitamente; los errores aparecen al operar, sin probes al arrancar.
- Objetos y PostgreSQL no comparten transacción → compensaciones, reemplazos y limpieza se definirán en el cambio del consumidor, no aquí.
- Sin consumidor actual → módulo importable probado, sin activar configuración S3 en la aplicación actual.

## Migration Plan

No hay migraciones ni cambios en datos o entidades. La futura implementación agrega dependencias, componentes, pruebas y una sección de configuración en README. No modifica `.env` real, crea recursos remotos ni necesita credenciales para CI.

Rollback: revertir el cambio de código, documentación y dependencias junto con su lockfile. No hay recursos remotos que eliminar ni datos que revertir.

## Verification

Vitest test-first por requisito: configuración válida/inválida; inicialización sin red; aplicación sin consumidor; subida con bytes y ContentType; eliminación idempotente; firma y vigencias inválidas; traducción de fallos de las tres operaciones. Usar dobles del cliente y firmador en el límite externo, y el compilador de NestJS para comprobar la resolución del contrato. No sustituir reglas de negocio por mocks: no se implementa dominio en este cambio.

Verificar comandos construidos y resultados observables del contrato, no solo existencia de clases. No usar Neon real, credenciales reales ni levantar infraestructura adicional. Las pruebas aisladas no afirman compatibilidad extremo a extremo con Neon.

Cierre de implementación: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` por incorporar configuración de aplicación y `openspec validate add-common-object-storage --strict`. La planificación actual se verifica por lectura estructural y validación estricta; no corresponde RED/GREEN de código todavía.
