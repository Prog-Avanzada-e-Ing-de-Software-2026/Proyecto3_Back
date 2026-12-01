# Spec Delta

## Purpose

Permitir cargar profesores y alumnos ficticios con usuarios propios y asignaciones válidas mediante seeds repetibles, sin modificar cuentas existentes ni dejar identidades sin su perfil cuando falla un alta.

## ADDED Requirements

### Requirement: Carga de profesores y alumnos

El sistema SHALL ofrecer `yarn db:seed profesores`, `alumnos` y `personas`. SHALL cargar una selección fija de 3 profesores y 10 alumnos con datos ficticios versionados. El compuesto SHALL ejecutar profesores antes de alumnos. Cada persona nueva SHALL tener su propio Usuario con el rol correspondiente. Trazabilidad: HU 16, HU 17 y RN-32.

#### Scenario: Carga conjunta
- **GIVEN** un administrador activo y los roles Profesor y Alumno activos, sin personas de la selección
- **WHEN** se ejecuta `yarn db:seed personas`
- **THEN** quedan 3 profesores y 10 alumnos nuevos con 13 usuarios distintos y sus respectivos roles
- **AND** el comando termina con código cero

#### Scenario: Carga independiente de profesores
- **GIVEN** un administrador activo y el rol Profesor activo
- **WHEN** se ejecuta `yarn db:seed profesores`
- **THEN** se cargan únicamente los profesores y sus usuarios, sin crear alumnos

### Requirement: Datos ficticios e identidad única

La selección SHALL declarar nombres, correos, documentos de ocho dígitos, teléfonos y fechas ficticios fijos. SHALL respetar la unicidad global del email y la unicidad del documento dentro de cada tipo de perfil, incluyendo las bajas. Un Usuario no se comparte entre un Alumno y un Profesor. Trazabilidad: RN-25, RN-32 y HU 16–17.

#### Scenario: Colisión con datos existentes
- **GIVEN** que el email o documento de una persona seleccionada pertenece a un par Usuario–perfil distinto
- **WHEN** se ejecuta el seed correspondiente
- **THEN** se informa el conflicto con código distinto de cero sin apropiarse de la cuenta ni modificar el par existente

#### Scenario: Cuenta aislada preexistente
- **GIVEN** que existe el email de una persona seleccionada pero no su perfil correspondiente
- **WHEN** se ejecuta el seed
- **THEN** se informa un conflicto sin vincular automáticamente esa cuenta a la persona ficticia

### Requirement: Credencial inicial basada en documento

Cada usuario nuevo SHALL admitir como contraseña inicial el documento ficticio de su persona, persistido únicamente mediante el hash vigente de autenticación. La carga SHALL conservar las credenciales existentes al repetirse. Trazabilidad: RN-33 y HU 16–17.

#### Scenario: Credencial inicial verificable
- **GIVEN** una persona nueva de la selección
- **WHEN** se carga su usuario y perfil
- **THEN** el hash guardado verifica contra su documento y no es el documento en texto plano

#### Scenario: Contraseña cambiada después del seed
- **GIVEN** un par completo existente cuya contraseña fue cambiada
- **WHEN** se repite la carga
- **THEN** su hash permanece idéntico y no se restablece la contraseña inicial

### Requirement: Asignación inicial de profesores activos

Cada alumno nuevo SHALL quedar asignado al profesor activo indicado en la selección. El seed independiente de alumnos SHALL exigir que sus profesores ya existan y estén activos, sin crearlos ni reactivar perfiles. Trazabilidad: HU 16 y RN-26.

#### Scenario: Asignaciones iniciales
- **GIVEN** los profesores activos de la selección ya cargados
- **WHEN** se ejecuta `yarn db:seed alumnos`
- **THEN** cada alumno nuevo queda vinculado al profesor previsto y a su propio usuario

#### Scenario: Profesor requerido ausente o inactivo
- **GIVEN** que falta un profesor requerido o está dado de baja
- **WHEN** se ejecuta el seed independiente de alumnos
- **THEN** finaliza con código distinto de cero antes de crear usuarios o alumnos e informa la dependencia faltante

### Requirement: Repetición sin sobrescrituras ni reactivación

La carga SHALL omitir los pares completos activos que coincidan en documento, email, rol y vínculo Usuario–perfil, preservando sus datos, asignaciones, auditoría y hash. SHALL rechazar las coincidencias dadas de baja sin reactivarlas. Los cambios de identidad requieren revisión explícita, no reconciliación automática. Trazabilidad: RN-25, RN-32 y RN-34.

#### Scenario: Segunda ejecución
- **GIVEN** una carga completada cuyos datos no identificatorios o asignaciones fueron editados
- **WHEN** se repite el seed
- **THEN** no se crean duplicados y las filas existentes permanecen idénticas, incluidas credenciales y auditoría

#### Scenario: Perfil o usuario dado de baja
- **GIVEN** un perfil o usuario de la selección dado de baja
- **WHEN** se ejecuta el seed correspondiente
- **THEN** se informa el conflicto con código distinto de cero y se conserva el estado previo del par

### Requirement: Alta atómica y auditada por persona

La carga SHALL crear cada Usuario con su Profesor o Alumno de forma atómica. SHALL exigir un administrador existente y activo identificado por `ADMIN_INICIAL_EMAIL`; las altas registran su identificador y fecha UTC, con los cuatro campos de edición y baja en null. Los perfiles nuevos quedan activos. Trazabilidad: RN-32, HU 16–17 y AGENTS.md §6.

#### Scenario: Auditoría de usuario y perfil
- **GIVEN** un administrador activo identificado
- **WHEN** se crea una persona de la selección
- **THEN** su Usuario y perfil tienen `createdAt` y `createdById` válidos y los otros cuatro campos de auditoría en null
- **AND** el perfil queda activo y vinculado al Usuario creado

#### Scenario: Falla en la persistencia del perfil
- **GIVEN** que la base rechaza el alta de un perfil nuevo
- **WHEN** se intenta crear el par
- **THEN** el comando falla y no persiste ni ese usuario ni ese perfil
- **AND** los pares confirmados anteriormente permanecen intactos para permitir un reintento

#### Scenario: Administrador o rol requerido inválido
- **GIVEN** un administrador ausente, inactivo o sin rol Administrador activo, o un rol requerido inexistente o dado de baja
- **WHEN** se ejecuta el seed correspondiente
- **THEN** falla antes de crear usuarios o perfiles y no inventa actores ni roles

### Requirement: Compatibilidad y ausencia de efectos externos

Los nuevos seeds SHALL ejecutarse mediante el runner existente sin requerir configuración S3 ni alterar los efectos de los comandos previos. No generan permisos nuevos ni modifican catálogo, autenticación o cuentas ajenas a su selección.

#### Scenario: Carga sin S3
- **GIVEN** la configuración de base, administrador y roles necesaria, sin variables S3
- **WHEN** se ejecuta `yarn db:seed personas`
- **THEN** la carga funciona sin acceder a almacenamiento de objetos ni ejecutar seeds de catálogo
