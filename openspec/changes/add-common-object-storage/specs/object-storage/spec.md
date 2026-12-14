## Purpose

Proveer configuración y operaciones técnicas comunes de almacenamiento de objetos para futuros consumidores, sin introducir flujos de negocio ni endpoints.

## ADDED Requirements

### Requirement: Configuración explícita del almacenamiento

El componente SHALL utilizar `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` y `S3_BUCKET`. MUST rechazar valores ausentes o vacíos y endpoints que no sean URLs HTTP o HTTPS al inicializarse, identificando los nombres de las variables inválidas sin revelar sus valores. No SHALL aplicar una región ni un bucket implícitos.

#### Scenario: Configuración válida

- **GIVEN** las cinco variables completas y un endpoint HTTPS válido
- **WHEN** se inicializa el componente
- **THEN** queda disponible con la región y el bucket configurados sin contactar al proveedor.

#### Scenario: Configuración inválida

- **GIVEN** una variable obligatoria ausente o vacía, o un endpoint inválido
- **WHEN** se inicializa el componente
- **THEN** la inicialización falla con los nombres afectados, sin revelar credenciales ni otros valores.

### Requirement: Incorporación sin efectos sobre consumidores existentes

Los componentes SHALL estar disponibles para importación explícita sin exigir configuración de almacenamiento a módulos que no los importen. Su inicialización MUST NOT crear buckets, generar credenciales ni subir, consultar o eliminar objetos.

#### Scenario: Aplicación sin consumidores de almacenamiento

- **GIVEN** la aplicación actual sin importar el componente y sin variables S3
- **WHEN** inicia con su configuración habitual
- **THEN** la ausencia de configuración S3 no introduce un fallo ni operaciones remotas nuevas.

### Requirement: Subida de objetos

El componente SHALL permitir subir bytes bajo una clave proporcionada por el consumidor al bucket configurado, conservando el tipo de contenido indicado. MUST devolver la clave únicamente después de que el proveedor confirme la subida, sin generar una URL de lectura como resultado de esta operación.

#### Scenario: Subida confirmada

- **GIVEN** una clave, bytes y un tipo de contenido
- **WHEN** el proveedor confirma la subida
- **THEN** se devuelve la misma clave y el objeto enviado conserva esos bytes y tipo de contenido.

### Requirement: Eliminación de objetos

El componente SHALL permitir eliminar un objeto por su clave en el bucket configurado. La ausencia del objeto MUST considerarse éxito conforme a la semántica de eliminación S3.

#### Scenario: Eliminación por clave

- **GIVEN** una clave de objeto
- **WHEN** el proveedor acepta la eliminación
- **THEN** la operación termina correctamente, incluso si el objeto ya no existía.

### Requirement: Enlaces temporales de lectura

El componente SHALL generar un enlace firmado de lectura para una clave y vigencia explícitas, sin descargar el objeto. MUST rechazar vigencias que no sean enteros entre 1 y 604800 segundos. Firmar un enlace no SHALL presentarse como prueba de existencia del objeto.

#### Scenario: Enlace de una hora

- **GIVEN** una clave y una vigencia de 3600 segundos
- **WHEN** se solicita un enlace de lectura
- **THEN** se devuelve un enlace firmado para esa clave y vigencia sin descargar ni comprobar remotamente el objeto.

#### Scenario: Vigencia inválida

- **GIVEN** una vigencia fraccionaria, no finita, menor que 1 o mayor que 604800
- **WHEN** se solicita un enlace
- **THEN** se rechaza la solicitud antes de invocar al firmador.

### Requirement: Fallos de almacenamiento encapsulados

El componente SHALL comunicar los fallos de subida, eliminación o firma mediante un error técnico común independiente del SDK, conservando la causa para diagnóstico interno. MUST NOT convertirlos en éxito, resultados vacíos o errores HTTP, ni incluir credenciales o URLs firmadas en su mensaje público.

#### Scenario: Fallo del proveedor o firmador

- **GIVEN** que falla una subida, eliminación o firma
- **WHEN** el componente comunica el fallo
- **THEN** devuelve un error común con la operación afectada y la causa interna, sin exponer detalles sensibles en su mensaje público.
