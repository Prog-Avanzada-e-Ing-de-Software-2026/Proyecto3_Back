# Spec Delta

## Purpose

Permitir preparar los cinco catálogos del gimnasio con datos iniciales en español y fotos almacenadas en el bucket configurado, mediante cargas repetibles que preservan los registros existentes.

## ADDED Requirements

### Requirement: Carga independiente y conjunta del catálogo

El sistema SHALL ofrecer `yarn db:seed` con los nombres `categorias-ejercicio`, `materiales`, `unidades`, `objetivos-plan`, `ejercicios` y `catalogo`. El último carga los catálogos de referencia antes de los ejercicios. Trazabilidad: HU 2, HU 26–29.

#### Scenario: Carga conjunta sobre catálogo vacío
- **GIVEN** un administrador activo identificado y un catálogo vacío
- **WHEN** se ejecuta `yarn db:seed catalogo`
- **THEN** quedan cargados los cinco catálogos y cada ejercicio referencia una categoría y una unidad existentes y un material existente cuando corresponde
- **AND** el proceso finaliza con código cero

#### Scenario: Dependencia faltante en carga independiente
- **GIVEN** que falta una referencia necesaria para la selección de ejercicios
- **WHEN** se ejecuta `yarn db:seed ejercicios`
- **THEN** el proceso finaliza con código distinto de cero e informa qué catálogo debe cargarse
- **AND** no crea ejercicios ni sube fotos

### Requirement: Selección de ejercicios en español

La carga SHALL utilizar una selección explícita, revisada y reproducible del dataset `hasaneyldrm/exercises-dataset`, con nombres traducidos e instrucciones españolas como descripción. SHALL documentar la revisión de origen y la atribución. Unidades y objetivos de plan se definen localmente, sin inferir valores inexistentes en el dataset. Trazabilidad: HU 2, HU 26–29.

#### Scenario: Datos disponibles para armar planes
- **GIVEN** el manifiesto de carga revisado con ejercicios y catálogos en español
- **WHEN** se ejecuta la carga inicial
- **THEN** solo se crean los ejercicios seleccionados, con nombres, descripciones y referencias en español
- **AND** no se importa automáticamente el resto del dataset ni campos ajenos al modelo

### Requirement: Repetición sin sobrescrituras

La carga SHALL reconocer registros existentes por nombre sin distinguir mayúsculas, conservar sus identificadores, datos y auditoría, e insertar solo los faltantes. SHALL detenerse ante coincidencias dadas de baja sin reactivarlas. La repetición sin cambios SHALL evitar nuevas subidas de fotos. Trazabilidad: HU 2, HU 26–29.

#### Scenario: Segunda ejecución y datos editados
- **GIVEN** una carga completada cuyos datos fueron posteriormente editados sin cambiar sus nombres
- **WHEN** se repite el mismo seed
- **THEN** no se duplican filas ni se modifican los datos o la auditoría existentes
- **AND** no se suben nuevamente las fotos de ejercicios existentes

#### Scenario: Nombre reservado por un registro dado de baja
- **GIVEN** un registro dado de baja con un nombre incluido en la carga
- **WHEN** se ejecuta el seed correspondiente
- **THEN** el proceso informa el conflicto y finaliza con código distinto de cero sin reactivar ni modificar ese registro

### Requirement: Fotos en el bucket configurado

Los ejercicios nuevos con foto en la selección SHALL almacenar la imagen en el bucket configurado y persistir una clave estable en `foto`, nunca bytes ni URLs firmadas. SHALL conservar la atribución del origen. La carga no cambia la política del bucket ni publica credenciales. Trazabilidad: RN-39 y HU 26.

#### Scenario: Alta con foto
- **GIVEN** un ejercicio nuevo con una imagen válida disponible y almacenamiento configurado
- **WHEN** se ejecuta su carga
- **THEN** la imagen queda en el bucket y `foto` contiene la clave del objeto subido
- **AND** el contenido y tipo de archivo corresponden a la imagen seleccionada

#### Scenario: Falla de subida
- **GIVEN** un ejercicio nuevo cuya imagen no puede subirse
- **WHEN** se intenta cargarlo
- **THEN** no se persiste ese ejercicio con una foto inexistente
- **AND** el proceso finaliza con código distinto de cero sin exponer credenciales

#### Scenario: Reintento después de falla de persistencia
- **GIVEN** una imagen subida cuyo ejercicio no pudo persistirse
- **WHEN** se reintenta la carga
- **THEN** se reutiliza la misma clave reservada para ese ejercicio y no se generan objetos con nombres nuevos en cada intento
- **AND** no se borran fotos ajenas ni se promete atomicidad entre almacenamiento y base de datos

### Requirement: Auditoría con administrador identificado

La carga SHALL exigir un administrador existente y activo identificado por la configuración de usuario inicial. En registros nuevos SHALL completar `createdAt` en UTC y `createdById` con ese usuario, dejando los cuatro campos de edición y baja en null. No crea actores ficticios. Trazabilidad: AGENTS.md §6; carga inicial de HU 2 y HU 26–29.

#### Scenario: Auditoría de altas
- **GIVEN** que `ADMIN_INICIAL_EMAIL` identifica un administrador activo existente
- **WHEN** se cargan registros nuevos
- **THEN** cada registro tiene fecha de creación y el identificador de ese administrador
- **AND** `updatedAt`, `updatedById`, `deletedAt` y `deletedById` permanecen en null

#### Scenario: Administrador ausente o inválido
- **GIVEN** que no se puede identificar un administrador activo mediante `ADMIN_INICIAL_EMAIL`
- **WHEN** se ejecuta un seed de catálogo
- **THEN** finaliza con código distinto de cero antes de escribir datos o subir imágenes e indica el requisito faltante

### Requirement: Compatibilidad de los seeds existentes

El sistema SHALL conservar los comandos, efectos y códigos de salida de `catalogo-identidad`, `usuario-inicial` y del rechazo de nombres desconocidos. Estos comandos no requieren configuración de almacenamiento por incorporar los nuevos seeds.

#### Scenario: Identidad sin almacenamiento configurado
- **GIVEN** la configuración necesaria para los seeds de identidad y ninguna variable S3
- **WHEN** se ejecuta uno de los seeds existentes
- **THEN** conserva su comportamiento previo sin inicializar almacenamiento

#### Scenario: Nombre desconocido
- **GIVEN** un nombre de seed no registrado
- **WHEN** se ejecuta `yarn db:seed` con ese nombre
- **THEN** finaliza con código distinto de cero y enumera los seeds disponibles sin abrir la base ni acceder al bucket
