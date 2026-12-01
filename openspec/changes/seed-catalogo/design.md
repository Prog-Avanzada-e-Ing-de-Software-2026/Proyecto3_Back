# Design

## Context

Ver `proposal.md`. Actualmente `registry.ts` registra dos seeds que consumen casos de uso. El catálogo cuenta con entidades, pero no tiene módulos de aplicación ni puertos implementados. El almacenamiento común ya ofrece `upload`, `delete` y `getReadUrl`; devuelve claves y se configura mediante variables S3 explícitas. `foto` es texto nullable.

## Goals / Non-Goals

**Goals:** carga inicial repetible, idioma español, referencias y auditoría verificadas, uso del almacenamiento existente.

**Non-Goals:** implementar los ABM de cinco agregados o generalizar el acceso directo al ORM fuera de esta excepción. Ver exclusiones de `proposal.md`.

## Decisions

### 1. Excepción local para carga inicial

Acceder al EntityManager contextual desde los nuevos seeds y resolver las entidades directamente. La excepción autorizada incluye la lectura del Usuario/Rol necesaria para identificar al administrador; no modifica usuarios ni roles. No agregar casos de uso, repositorios intermediarios, carpetas vacías ni módulos CRUD. Documentar esta excepción acotada en AGENTS.md y arquitectura al implementar; conservar explícitamente la regla general y los seeds de identidad existentes.

Alternativa descartada por pedido del usuario: crear casos de uso y puertos solo para habilitar la carga. Tampoco se usarán SQL crudo o nativeUpdate: se persisten entidades y se completan sus seis campos de auditoría explícitamente.

### 2. Entrypoints independientes y composición

Registrar los seis nombres especificados. `catalogo` invoca primero categorías, materiales, unidades y objetivos, y luego ejercicios, reutilizando las mismas funciones de los seeds independientes. Conservar el runner y RequestContext existentes. Comprobar referencias de la selección antes de subir imágenes; los seeds independientes de referencias no necesitan S3.

El almacenamiento se compone solo para `ejercicios` y `catalogo`; no importar ObjectStorageModule globalmente. La selección del nombre sigue validándose antes de levantar Nest. Reutilizar OBJECT_STORAGE/IObjectStorage, sin un segundo cliente S3 ni cambios a su contrato.

### 3. Manifiesto versionado y datos revisados

Propuesta para aprobación: 30 ejercicios representativos, no un importador general. Mantener una lista explícita con ID de origen, nombre español, instrucciones españolas, categoría, material opcional, unidad y ruta de imagen. Registrar el commit del dataset elegido al preparar los datos y sus avisos de licencia. No guardar IDs externos como claves primarias del dominio ni agregar columnas.

Las categorías se revisan según el lenguaje del proyecto y no se equiparan automáticamente con músculos. Traducir nombres y equipamiento; peso corporal no exige inventar un Material. Definir las unidades por ejercicio y una lista local de objetivos de plan. Validar nombres únicos sin distinguir mayúsculas y referencias completas. La revisión concreta del manifiesto es parte de la implementación, sin cambiar el alcance de esta selección.

Conservar una copia local de las imágenes seleccionadas y del manifiesto para que repetir el seed no descargue un GitHub mutable. No agregar los 1.324 archivos ni GIF. Si no se dispone de instrucciones españolas o de una imagen válida para un candidato, elegir otro antes de aprobar el manifiesto; no sustituir contenido inglés silenciosamente.

Alternativa descartada: consultar main de GitHub durante cada ejecución, porque hace la carga dependiente de red, cambios ajenos y traducciones variables.

### 4. Idempotencia y auditoría

Resolver ADMIN_INICIAL_EMAIL contra un administrador activo existente antes de cualquier efecto. No solicitar su contraseña para este proceso ni crear un usuario sistema. La excepción de proceso interno no habilita auditoría anónima. Verificar los seis campos a través de la carga pública y PostgreSQL real.

Buscar coincidencias de nombres sin distinguir mayúsculas e incluyendo bajas para distinguir el conflicto. Los registros activos existentes se preservan; los dados de baja provocan un error explícito sin reactivación. La identidad por nombre no pretende sincronizar renombres: si se renombra manualmente un dato, se debe revisar el manifiesto antes de volver a cargarlo.

No prometer ejecución concurrente de seeds: se ejecutan de a uno. Las restricciones existentes protegen duplicados; cualquier conflicto inesperado se reporta con salida fallida, no se oculta.

### 5. Fotos mediante la integración existente

Usar claves deterministas bajo `ejercicios/seed/<id-origen>.jpg`, reservadas para esta selección. Subir solo la miniatura de cada ejercicio que todavía no existe. Guardar la clave devuelta por upload en `foto`; una futura lectura resolverá acceso mediante getReadUrl sin persistir la firma. No cambiar políticas de acceso ni agregar lectura HTTP en este cambio.

Comprobar que los bytes preparados correspondan a una imagen admitida y enviar su tipo MIME correcto. Conservar los avisos del origen y su resolución original, sin presentar la atribución como sustituto de una licencia.

Subir antes de persistir el ejercicio. PostgreSQL y S3 no comparten transacción: si falla S3, no crear ese ejercicio; si falla PostgreSQL después de subir, informar el fallo y permitir reintento con la misma clave. No ejecutar delete automáticamente, pues podría borrar una imagen utilizada o preexistente. La posible imagen huérfana se documenta para revisión manual, sin afirmar rollback distribuido.

## Risks / Trade-offs

- Persistencia directa fuera del diseño general → excepción explícita, solo en estos seeds y sin alterar flujos de negocio.
- Bucket y base no atómicos → claves estables, fallos visibles y ninguna limpieza destructiva automática.
- Subida con PutObject puede reemplazar un objeto en la misma clave → prefijo reservado y confirmación del destino antes de la ejecución real; no usar nombres arbitrarios suministrados por terceros.
- Traducciones o unidades incorrectas → manifiesto pequeño revisado, validación de referencias y pruebas representativas.
- El uso académico no demuestra derechos sobre los medios → conservar LICENSE/NOTICE y no afirmar autorización no aportada. Fuentes: https://github.com/hasaneyldrm/exercises-dataset/blob/main/LICENSE y https://github.com/hasaneyldrm/exercises-dataset/blob/main/NOTICE.md.
- Credenciales y entorno compartido → no leer ni exponer .env; pruebas contra infraestructura aislada; ejecución real exige autorización del destino, operación y credencial configurada.

## Migration Plan

No se crean migraciones ni dependencias nuevas. La implementación nace en `feature/seed-catalogo` desde develop, previa aprobación. Documentar el orden: migraciones, catalogo-identidad, usuario-inicial y catalogo.

Revertir el código no elimina datos ni objetos previamente cargados. Cualquier borrado requiere revisión de referencias, identificación de los datos creados y aprobación explícita; no ofrecer un rollback destructivo automático.

## Verification

Aplicar RED → GREEN por comportamiento. Validar datos y fallos con Vitest y dobles de IObjectStorage, no del ORM para acreditar integridad. Ejecutar la carga mediante su interfaz de registro/runner contra PostgreSQL 18 aislado con Testcontainers: referencias, persistencia, seis campos de auditoría, segunda ejecución, preservación de ediciones y errores. Capturar las subidas con un doble del puerto para comprobar claves, bytes y MIME; eso no acredita acceso al bucket real.

Cubrir administrador ausente, dependencia faltante, conflicto con baja y fallos S3/PostgreSQL. Mantener regresiones de los seeds existentes y comprobar que identidad no requiere S3. Comparar los comandos existentes antes y después en estado aislado, incluyendo salida y código, salvo el listado de nombres disponibles que se amplía deliberadamente.

Verificar `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate seed-catalogo --strict`. Ninguna prueba usa el bucket real por defecto. Una prueba remota es independiente y requiere confirmar destino/operación/credencial; su ausencia se informa sin sustituirla por un supuesto éxito.
