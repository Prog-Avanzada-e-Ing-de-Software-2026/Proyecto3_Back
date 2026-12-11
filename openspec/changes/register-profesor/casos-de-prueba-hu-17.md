# Casos de prueba de HU 17

Los identificadores PROF-ALTA-* son propuestos. Preparar datos independientes para cada ejemplo. Usar una sesión de administrador con permiso profesor:crear salvo que el caso indique otra condición. [Historia de usuario](../../../docs/dominio/User%20Stories.md) · [Reglas de negocio](../../../docs/dominio/Reglas%20de%20negocio.md) · [Acuerdo de testing](../../../docs/agreements/testing.md) · [Contrato de alta](specs/identidad-usuario/spec.md)

Para Sistema, usar el formulario de alta de profesores con el backend integrado. Para Integración, usar NestJS y PostgreSQL 18 con Testcontainers, y comprobar el estado persistido en los rechazos. La validación unitaria de documento complementa las comprobaciones del formulario y de la base de datos. [Integración HTTP](../../../test/integration/profesores.spec.ts) · [Validador de documento](../../../src/modules/profesores/domain/services/exigir-documento-profesor-disponible.spec.ts)

La regresión de Integración para PROF-ALTA-03 y PROF-ALTA-04 incluye dos altas que pasan la consulta previa y compiten al guardar. Se comprueba el motivo del rechazo y que solo se conserve el par Profesor–Usuario ganador.

## Casos

| PROF-ALTA-01 | |
| --- | --- |
| **Scenario Outline** | Registrar a un profesor activo y comprobar su credencial inicial |
| Flujo | **Given** un administrador autorizado, un email libre y el documento 0123456 disponible entre profesores.<br>**When** registra al profesor con los cinco datos obligatorios y &lt;fecha de ingreso&gt;.<br>**Then** el sistema informa que el profesor fue registrado correctamente y guarda el perfil activo con &lt;fecha esperada&gt;.<br>**And** la cuenta queda vinculada al perfil y el profesor puede iniciar sesión con su email y el documento 0123456. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir dar de alta un profesor indicando nombre, número de documento, número de teléfono, fecha de nacimiento y email (obligatorios).<br>CA: El sistema debe asignar la fecha de ingreso (por defecto, la actual) y dejar al profesor activo.<br>CA: El sistema debe crear el usuario del profesor y generar una credencial inicial que sea su documento.<br>CA: El sistema debe informar que el profesor fue registrado correctamente. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Fecha de ingreso | Fecha esperada |
| --- | --- |
| Sin indicar una fecha de ingreso | Fecha actual al confirmar el alta |
| Con el 4 de diciembre de 2026 a las 15:30 de Argentina | La fecha y hora indicadas |

| PROF-ALTA-02 | |
| --- | --- |
| **Scenario Outline** | Impedir el alta cuando falta un dato obligatorio |
| Flujo | **Given** un administrador autorizado y una solicitud con todos los datos obligatorios válidos salvo &lt;campo sin completar&gt;.<br>**When** intenta registrar al profesor.<br>**Then** el sistema indica que falta &lt;campo sin completar&gt; e impide el alta.<br>**And** la solicitud no crea un Profesor ni un Usuario. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir dar de alta un profesor indicando nombre, número de documento, número de teléfono, fecha de nacimiento y email (obligatorios). |
| Tipo de prueba/s | Sistema, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Campo sin completar |
| --- |
| Nombre |
| Número de documento |
| Número de teléfono |
| Fecha de nacimiento |
| Email |

| PROF-ALTA-03 | |
| --- | --- |
| **Scenario Outline** | Rechazar un email que ya pertenece a otro usuario |
| Flujo | **Given** un administrador autorizado, un documento disponible y un email que pertenece a &lt;usuario existente&gt;.<br>**When** solicita el alta con el mismo email en mayúsculas y los demás datos válidos.<br>**Then** el sistema informa que el email ya está registrado.<br>**And** conserva la cuenta existente y no crea un Usuario ni un Profesor. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe rechazar un email ya usado por otro usuario. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Usuario existente |
| --- |
| Un usuario activo con rol Alumno |
| Un usuario activo con rol Profesor |
| Un usuario dado de baja |

| PROF-ALTA-04 | |
| --- | --- |
| **Scenario Outline** | Rechazar un documento registrado por otro profesor |
| Flujo | **Given** un administrador autorizado, un email libre y un documento registrado por &lt;profesor existente&gt;.<br>**When** solicita el alta con ese documento y los demás datos válidos.<br>**Then** el sistema informa que el documento ya está registrado.<br>**And** conserva el perfil existente y el email nuevo queda disponible. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe rechazar un profesor con número de documento ya registrado.<br>RN: No se pueden tener registrados dos alumnos o dos profesores con igual número de documento. |
| Tipo de prueba/s | Sistema, Unitaria, Integración |
| Estado | Backend automatizado. Sistema pendiente |
| Descripción del error | - |

| Profesor existente |
| --- |
| Un profesor activo |
| Un profesor dado de baja |

| PROF-ALTA-05 | |
| --- | --- |
| **Scenario** | Admitir un documento utilizado solamente por un alumno |
| Flujo | **Given** un administrador autorizado y un Alumno ya registrado con el documento 0123456, sin un Profesor con ese documento.<br>**When** registra a un profesor con el documento 0123456 y un email diferente y disponible.<br>**Then** el sistema confirma el alta de Profesor y conserva el perfil y la cuenta del Alumno. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe rechazar un profesor con número de documento ya registrado.<br>RN: No se pueden tener registrados dos alumnos o dos profesores con igual número de documento. |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| PROF-ALTA-06 | |
| --- | --- |
| **Scenario Outline** | Impedir el registro de un profesor sin acceso al alta |
| Flujo | **Given** datos válidos y &lt;solicitante&gt;.<br>**When** intenta acceder al alta o enviar la solicitud de registro.<br>**Then** el sistema impide completar el alta por &lt;motivo&gt; y no crea un Profesor ni un Usuario. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir dar de alta un profesor indicando nombre, número de documento, número de teléfono, fecha de nacimiento y email (obligatorios). |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Solicitante | Motivo |
| --- | --- |
| Una persona sin sesión | Falta de autenticación |
| Un usuario autenticado sin permiso profesor:crear | Falta de permiso para el alta |

| PROF-ALTA-07 | |
| --- | --- |
| **Scenario Outline** | Rechazar un valor inválido o un estado activo indicado por el cliente |
| Flujo | **Given** un administrador autorizado y datos válidos salvo por &lt;entrada&gt;.<br>**When** solicita el alta.<br>**Then** el sistema rechaza la solicitud por &lt;motivo&gt; y no crea un Profesor ni un Usuario. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe permitir dar de alta un profesor indicando nombre, número de documento, número de teléfono, fecha de nacimiento y email (obligatorios).<br>CA: El sistema debe asignar la fecha de ingreso (por defecto, la actual) y dejar al profesor activo. |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |

| Entrada | Motivo |
| --- | --- |
| Email sin formato válido | El email tiene un formato inválido |
| Fecha de nacimiento 2026-02-29 | La fecha de nacimiento no existe en el calendario |
| Fecha de ingreso explícitamente nula | La fecha de ingreso debe indicar un instante válido cuando se envía |
| Estado activo enviado como falso | El estado activo se asigna en el servidor |
| DNI con seis dígitos | El DNI requiere siete u ocho dígitos |
| DNI con nueve dígitos | El DNI requiere siete u ocho dígitos |
| DNI con una letra | El DNI solo admite dígitos |
| DNI con puntos | El DNI requiere dígitos sin separadores |
| DNI enviado como número | El DNI se recibe como texto |

| PROF-ALTA-08 | |
| --- | --- |
| **Scenario** | Revertir la creación del usuario si falla el guardado del perfil |
| Flujo | **Given** un administrador autorizado, un documento y un email disponibles y una condición de persistencia que rechaza el guardado del perfil.<br>**When** solicita el alta y falla la escritura de Profesor.<br>**Then** el sistema informa que el registro no pudo completarse.<br>**And** no queda persistido el Usuario ni el Profesor de la solicitud. |
| HU asociadas | HU 17 |
| Criterios de aceptación y reglas de negocio | CA: El sistema debe crear el usuario del profesor y generar una credencial inicial que sea su documento. |
| Tipo de prueba/s | Integración |
| Estado | Backend automatizado |
| Descripción del error | - |
