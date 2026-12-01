# Proposal

## Why

Preparar la configuración y los componentes comunes de almacenamiento de archivos en Neon antes de implementar sus consumidores. Esto permite reutilizar una integración S3 encapsulada sin acoplar futuros casos de uso al SDK ni almacenar credenciales o enlaces temporales en las entidades.

## What Changes

- Configuración validada mediante las cuatro variables provistas por Neon y `S3_BUCKET` para seleccionar el bucket.
- Componentes inyectables en `common/` para subir objetos, eliminarlos y generar enlaces temporales de lectura.
- Adaptador S3 compatible con Neon, con errores técnicos encapsulados y sin operaciones remotas durante la inicialización.
- Pruebas aisladas y documentación de configuración sin secretos reales.

## Capabilities

### New Capabilities

- `object-storage`: configuración y operaciones técnicas comunes de almacenamiento de objetos, sin consumidores de negocio.

### Modified Capabilities

Ninguna. Las capacidades existentes de identidad, errores HTTP y logging no cambian.

## Impact

- Implementación futura en `src/common/application/storage/` y `src/common/infrastructure/storage/`; módulo NestJS importable explícitamente.
- Dependencias futuras: `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner`, instaladas con Yarn. `dotenv` ya existe y se reutiliza.
- Documentación de variables en README; no se lee ni modifica el `.env` real.
- Sin entidades, migraciones ni contratos HTTP afectados.
- Trazabilidad: habilitador técnico del futuro manejo de fotos de ejercicios; no implementa historias ni reglas de negocio y no agrega tags RN artificiales.

## Fuera de alcance

- Casos de uso, controllers, endpoints, DTOs, permisos y Swagger.
- Cambios en `Ejercicio.foto`, esquema, migraciones o registros existentes.
- Flujos de asociación, reemplazo y eliminación de fotos de ejercicios, compensaciones y limpieza de huérfanos.
- Carga directa desde el navegador, URLs de subida, CORS y políticas de validación de imágenes.
- Crear buckets, generar credenciales, cambiar permisos o ejecutar pruebas contra Neon real.
- Registrar globalmente el módulo o exigir credenciales de almacenamiento al iniciar la aplicación actual sin consumidores.
