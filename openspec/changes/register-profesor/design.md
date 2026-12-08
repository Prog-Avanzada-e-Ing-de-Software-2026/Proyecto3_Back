# Design

## Context

En `develop`, Profesor ya declara `activo`, `fechaNacimiento`, `fechaIngreso`, la relación propietaria 1:1 con Usuario y una restricción única para `numeroDocumento`. Usuario tiene una restricción única para `email`. El catálogo ya incluye `profesor:crear`. `CreateUsuarioUseCase.execute` normaliza y comprueba el email, resuelve el rol, genera el hash, audita y persiste.

## Goals / Non-Goals

**Goals**

- Exponer un comando de alta con el permiso y la auditoría existentes.
- Aplicar RN-25 en el dominio y crear la identidad requerida por la HU 17 en una sola transacción con el perfil.

**Non-Goals**

- Cubrir otras operaciones sobre profesores o alumnos, enviar la credencial o incorporar dependencias y migraciones.

## Decisions

1. **Contrato HTTP.** Crear `CreateProfesorDto` y documentarlo con Swagger. Nombre, documento y teléfono se reciben como textos obligatorios. El DTO valida siete u ocho dígitos de DNI sin separadores tras recortar los espacios externos. El email también se valida tras recortar espacios. `fechaNacimiento` se conserva como fecha de calendario. `fechaIngreso` acepta un instante con zona u omisión. Se rechazan valores nulos, inválidos o sin zona. Aplicación toma el instante del alta una vez y lo usa para ambas auditorías y para el valor por defecto de `fechaIngreso`. `Profesor.crear` fija el estado activo. El controller obtiene el actor con `@ActorActual()`, usa `@RequierePermiso` y devuelve `{ id, mensaje }`.
2. **Unicidad de documento.** El validador de dominio de RN-25 normaliza el documento y consulta el puerto existente de Profesor, incluidas las bajas. La consulta admite excluir el id del propio Profesor para reutilizarla al editar. Si el documento está disponible, devuelve el valor normalizado para el perfil y la credencial inicial. Identidad comprueba el email en aplicación. Si PostgreSQL rechaza una escritura concurrente, el adaptador captura el error fuera del método transaccional para incluir el flush y el commit. Traduce las restricciones de email y documento al error semántico correspondiente. El filtro global responde HTTP 409 tanto para los duplicados de la consulta previa como para los detectados al guardar.
3. **Usuario y Profesor en una transacción.** `CreateUsuarioUseCase.execute` normaliza el email, consulta el histórico, resuelve el rol, genera el hash y devuelve el Usuario auditado en memoria. Profesor lo invoca con el rol Profesor, crea el perfil con el mismo instante de auditoría y llama al puerto `createWithUsuario`. El adaptador escribe ambas raíces en una transacción declarada con `@Transactional()`. El seed del administrador inicial delega en `CreateUsuarioInicialUseCase`, que compone la creación con el guardado mediante el puerto de Usuario y conserva la idempotencia. Guardar el Usuario antes de guardar el perfil podría confirmar una cuenta sin perfil.
4. **Credencial inicial.** `CreateUsuarioUseCase` exige una credencial no vacía y aplica el hash al texto que recibe. El alta de Profesor pasa el documento normalizado, que puede tener menos de ocho caracteres según lo acordado para HU 17. El seed del administrador inicial y la restauración de contraseña mantienen su mínimo en sus propios flujos. Convertir el documento a número podría quitar ceros iniciales.
5. **Integración de módulos.** Profesores consume un proveedor exportado por Auth; aplicación no accede al repositorio de Usuario ni al ORM. Registrar el controller en `ProfesoresModule` y comprobar que el módulo quede accesible desde la composición de la aplicación. Se reutilizan las entidades Profesor y Usuario, las restricciones y las migraciones ya aplicadas por `develop`.

## Risks / Trade-offs

- La consulta previa puede admitir dos solicitudes concurrentes antes de que PostgreSQL aplique la restricción de unicidad.
- La credencial inicial coincide con un dato del perfil por HU 17. La respuesta solo expone la confirmación y el id. El filtro global presenta los fallos técnicos con un error genérico.
- Un rollback del código retira el endpoint sin revertir migraciones. Los pares ya registrados siguen siendo válidos en el esquema existente.

## Testing

Cubrir RN-25 con una prueba de dominio del validador de documento. Usar la aplicación Nest inicializada y PostgreSQL 18 mediante Testcontainers para el éxito, los rechazos HTTP y el acceso con la credencial real. Verificar la atomicidad observando las filas persistidas tras un rechazo que ocurra durante la escritura. Reutilizar el arnés e2e existente. [Matriz de casos](casos-de-prueba-hu-17.md)
