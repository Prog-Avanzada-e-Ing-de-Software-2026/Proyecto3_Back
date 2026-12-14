# Design

## Context

Ver `proposal.md`. Usuario, Profesor y Alumno existen y declaran sus campos, relaciones uno a uno y auditoría. Profesor y Alumno ofrecen `crear`; activo se mantiene coherente con la baja lógica mediante checks de PostgreSQL. El email es único global; el documento es único por tipo de perfil, incluso en bajas. La documentación de dominio exige documento como contraseña inicial y profesor activo al dar de alta alumnos.

El runner recibe el contexto de Nest y ejecuta dentro de RequestContext. AuthModule registra PASSWORD_HASHER con Argon2PasswordHasher, aunque no lo exporta; el contexto global puede resolverlo con `app.get`, comportamiento que debe verificarse. No agregar exportaciones ni otro hasher por suposición.

## Goals / Non-Goals

**Goals:** datos ficticios reproducibles, pares Usuario–perfil atómicos, roles y asignaciones correctos y repetición conservadora.

**Non-Goals:** implementar ABM, cambiar autenticación o crear otra arquitectura de carga. Ver exclusiones de la propuesta.

## Decisions

### 1. Excepción acotada de acceso directo

Extender en AGENTS.md y arquitectura la autorización del usuario solo a estos seeds y sus usuarios. El seed accede al EntityManager contextual, construye Usuario/Profesor/Alumno por sus métodos `crear`, y completa auditoría explícita. No invoca casos de uso ni introduce puertos para esta carga. Mantener intactos los seeds de identidad y las rutas normales.

Reutilizar el runner y las validaciones de dominio existentes. La resolución del administrador conserva el criterio ya usado en la carga: ADMIN_INICIAL_EMAIL normalizado, usuario y rol Administrador activos. Si en la base elegida existe un helper compartible, reutilizarlo sin alterar sus consumidores; la implementación no debe depender de importar archivos privados de la rama de catálogo. No crear un framework genérico de seeds.

Alternativa descartada por pedido explícito: casos de uso nuevos solo para datos iniciales. También se descarta llamar CreateUsuarioUseCase por fuera de la transacción del perfil, pues confirma su escritura por separado.

### 2. Datos fijos, credenciales derivadas y asignaciones

Proponer 3 profesores y 10 alumnos en un manifiesto versionado de demostración. Usar emails distintos de ejemplo, DNI ficticios de ocho dígitos, teléfonos y fechas fijos. Los DNI se mantienen distintos en la selección por claridad, sin agregar una regla de unicidad global que el dominio no exige.

Cada alumno declara la referencia al documento de un profesor de la selección; `personas` carga profesores antes de alumnos y `alumnos` exige sus referencias previamente cargadas y activas. HU 16 obliga a asignar profesor en el alta aunque el modelo general admita null después de una desasignación.

Hashear el documento con PASSWORD_HASHER/IPasswordHasher existentes y validar la credencial con la política vigente. No persistir el documento en passwordHash ni agregar una contraseña alternativa de entorno. El documento sigue siendo visible como dato ficticio del perfil: que la credencial se derive de él no la vuelve adecuada para producción. Documentar correos/documentos y uso exclusivamente de demostración.

### 3. Prevalidación y reconocimiento conservador

Antes de escribir en cada seed independiente, resolver el administrador, el rol requerido activo, las referencias y las coincidencias de toda su selección. Consultar bajas explícitamente para no tomar un email/documento reservado como disponible. Comprobar que un Usuario previsto no pertenezca a otro perfil, incluso de otro tipo.

Identificar el par por documento del perfil y email normalizado del usuario; omitir solo si ambos apuntan entre sí, tienen rol correcto y están activos. Preservar nombre, teléfono, fechas, observaciones, asignación, auditoría y credencial existentes. Si un email o DNI corresponde a otro par, el usuario no tiene perfil, hay un vínculo inconsistente o una baja, fallar sin apropiación, reparación, sobrescritura ni reactivación.

Alternativa descartada: upsert por email que reasigna una cuenta a datos ficticios o resetea contraseñas. Tampoco sincronizar asignaciones de perfiles ya existentes: se conservan los cambios hechos después de la primera carga.

### 4. Una transacción por par

Crear Usuario y su perfil con `em.transactional` usando el EntityManager del callback; persistir ambos dentro de esa transacción. Los seis campos de auditoría de ambas entidades los completa el seed con el administrador y el mismo instante de alta. La transacción es local a esta excepción, no una habilitación para usar el ORM en application.

Si falla el perfil, PostgreSQL revierte el Usuario. Los pares confirmados anteriormente permanecen; no se promete atomicidad de la selección completa. Los reintentos usan un contexto fresco y omiten pares completos. Los índices y checks existentes siguen siendo la última protección frente a colisiones; no se promete ejecución concurrente ni se oculta un conflicto inesperado.

### 5. Comandos sin almacenamiento ni cambios de esquema

Registrar `profesores`, `alumnos` y `personas` como SeedRunner existentes. El compuesto reutiliza las funciones de los seeds independientes. No incorporarlos a los nombres que componen ObjectStorageModule ni ejecutar `catalogo` como efecto secundario. No cambiar AppModule, entidades, migraciones, permisos ni dependencias.

## Risks / Trade-offs

- Cuenta sin perfil o apropiación de identidad → transacción por par y rechazo de vínculos preexistentes incoherentes.
- Datos dados de baja ocultos por el filtro global → búsqueda explícita de conflictos incluyendo bajas; no reactivación.
- Credenciales predecibles exigidas por RN-33 → datos solo de demostración, hash vigente y ninguna restauración de contraseñas al repetir.
- Usuarios o roles inactivos → prevalidación con estado y baja coherentes; sin actores ficticios.
- Regresión del runner/actor compartidos → pruebas de los comandos existentes y diferencial de comportamiento contra la base elegida.
- Permisos con nombres antiguos en el spec de identidad → discrepancia preexistente, fuera de alcance; no cambiar el catálogo técnico ni los permisos en este cambio.

## Migration Plan

Sin migraciones ni instalación de dependencias. Implementar después de aprobación en `feature/seed-personas` desde develop, sin mover ni publicar los commits de catálogo. Este cambio debe poder apoyarse en el runner y servicios de identidad ya presentes en develop, sin depender de los nuevos archivos de la rama de catálogo. Si ambos cambios coinciden al integrarse, resolver el registro conservando todos los nombres, sin hacer merges automáticamente.

Orden de uso: migraciones, `catalogo-identidad`, `usuario-inicial`, y `personas`. Los catálogos de ejercicios no son dependencia. Revertir código no elimina usuarios ni perfiles ya cargados; cualquier limpieza posterior requiere identificar referencias y autorización explícita.

## Verification

Test-first desde el registro público con PostgreSQL 18 temporal mediante la infraestructura existente: altas y relaciones de los 13 pares, roles, auditoría de Usuario/perfil, verificación real del hash contra DNI, asignaciones a profesores activos, repetición y preservación del hash modificado. Usar el hasher real para acreditar credenciales; no mocks ORM para acreditar atomicidad.

Probar roles/administrador/referencias inválidos antes de escrituras, colisiones de DNI/email, cuentas aisladas, usuarios ya vinculados, bajas y rollback real provocado por un rechazo de PostgreSQL al insertar un perfil. Incluir cobertura de que no se impone DNI único entre tablas diferentes. No ejecutar contra la base del usuario ni usar S3.

Ejecutar typecheck, lint, suite completa, e2e por tocar persistencia, check:docs y validación OpenSpec estricta. Comparar comandos existentes con la base, permitiendo solo la ampliación deliberada de nombres disponibles. El control independiente se enfoca en identidad/credenciales y transacciones; no sustituye las pruebas reales.
