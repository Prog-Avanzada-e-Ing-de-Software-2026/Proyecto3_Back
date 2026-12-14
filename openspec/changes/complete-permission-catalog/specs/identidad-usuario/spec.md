# Spec Delta

## MODIFIED Requirements

### Requirement: Catálogo de permisos

El sistema SHALL persistir permisos con nombre único sin distinguir mayúsculas y descripción. MUST conservar los siete permisos actuales de autorización y agregar los 33 permisos de gestión definidos en los escenarios, aun sin endpoints. Cada nombre MUST seguir `recurso:acción`, en minúsculas y sin tildes, para una operación. El nombre MUST NOT reutilizarse. Esta excepción no asigna permisos a roles.

#### Scenario: Nombre de permiso repetido

- **GIVEN** un permiso existente
- **WHEN** se intenta registrar otro con el mismo nombre, sin espacios circundantes y sin distinguir mayúsculas
- **THEN** se rechaza como nombre duplicado

#### Scenario: Permisos requeridos disponibles

- **GIVEN** un esquema recién aplicado
- **WHEN** se ejecuta la carga inicial
- **THEN** el catálogo contiene `rol:consultar`, `rol:crear`, `rol:editar`, `rol:permisos`, `permiso:consultar`, `permiso:crear` y `permiso:editar`

#### Scenario: Permisos de gestión del MVP disponibles

- **GIVEN** un esquema recién aplicado
- **WHEN** se ejecuta la carga inicial
- **THEN** el catálogo contiene los siete permisos anteriores y cada combinación de recurso y acción de esta tabla (40 permisos iniciales en total)

| Recurso | Acciones | Trazabilidad |
| --- | --- | --- |
| `plan` | `crear`, `editar`, `eliminar` | HU 1, 6 y 7 |
| `alumno` | `crear`, `consultar`, `editar`, `eliminar`, `asignar`, `reactivar` | HU 16, 18, 20, 23, 24 y 25 |
| `profesor` | `crear`, `consultar`, `editar`, `eliminar` | HU 17, 19, 21 y 25 |
| `ejercicio` | `crear`, `consultar`, `editar`, `eliminar` | HU 26 |
| `categoria-ejercicio` | `crear`, `consultar`, `editar`, `eliminar` | HU 27 |
| `material` | `crear`, `consultar`, `editar`, `eliminar` | HU 28 |
| `unidad` | `crear`, `consultar`, `editar`, `eliminar` | HU 29 |
| `objetivo-plan` | `crear`, `consultar`, `editar`, `eliminar` | HU 2 |

#### Scenario: Datos propios y autenticación no generan permisos de gestión

- **GIVEN** las consultas de planes e información de alumnos asignados (HU 3–5 y 22), los entrenamientos y estadísticas (HU 8–13) y el acceso y recuperación (HU 14–15)
- **WHEN** se carga el catálogo inicial
- **THEN** no se agregan permisos por esas acciones: se conservan sus reglas de rol, actividad y pertenencia, sin nuevos permisos `plan:consultar`, `entrenamiento:*`, `seguimiento:*` ni de autenticación

### Requirement: Carga inicial del catálogo

La carga inicial de roles, permisos y asignaciones SHALL ejecutarse como proceso interno declarado, MUST poder repetirse sin duplicar filas y MUST registrar el momento de cada alta. La ampliación MUST agregar solo permisos faltantes y conservar las definiciones y asignaciones predeterminadas actuales de todos los roles, además de todo rol y asignación ya persistidos.

#### Scenario: Primera ejecución de la carga

- **GIVEN** un esquema sin roles ni permisos
- **WHEN** se ejecuta la carga inicial
- **THEN** existen los 40 permisos iniciales y los tres roles actuales con exactamente sus asignaciones predeterminadas previas: Administrador con los siete permisos de autorización y Profesor y Alumno sin permisos

#### Scenario: Segunda ejecución de la carga

- **GIVEN** el catálogo inicial completo
- **WHEN** se repite la carga
- **THEN** no se agrega ni modifica ninguna fila ni asignación

#### Scenario: Ejecución interrumpida

- **GIVEN** una ejecución interrumpida después de crear parte de los permisos y antes de crear los roles
- **WHEN** se ejecuta nuevamente la carga
- **THEN** se completa el catálogo sin duplicar permisos ni ampliar las asignaciones predeterminadas

#### Scenario: Catálogo existente con roles personalizados

- **GIVEN** los siete permisos anteriores, roles existentes con asignaciones personalizadas y otros permisos creados manualmente
- **WHEN** se ejecuta la carga ampliada
- **THEN** solo se crean permisos iniciales faltantes; los permisos ajenos, los roles, sus datos de auditoría y sus asignaciones no cambian
