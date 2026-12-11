# Tasks

## 1. Dominio

- [x] 1.1 Separar `DatosAlumnoInput` de `CrearAlumnoInput` y extraer `Alumno.modificarDatos()`, reutilizado por `Alumno.crear()` sin cambiar su comportamiento de alta (HU 18, Datos editables y atributos protegidos). Verificación posterior de invariantes y de los tres estados de observaciones.
- [x] 1.2 Extender `exigirDocumentoAlumnoDisponible()` y el puerto con el identificador a excluir, conservando la unicidad por tipo de perfil y los alumnos dados de baja (HU 18, Unicidad de documento y email al editar Alumno; RN-25). Verificación posterior de valores propios y duplicados.

## 2. Persistencia

- [x] 2.1 Incorporar `findByIdIncluyendoBajaAislado()` como lectura aislada y `updateWithUsuario()` como escritura transaccional con bloqueo Alumno → Usuario, escritura selectiva de fecha de ingreso y observaciones, auditoría y traducción de conflictos únicos (HU 18, Actualización atómica del Alumno y su Usuario; RN-25). Verificación posterior de atomicidad, rollback, campos omitidos y conflictos concurrentes.

## 3. Aplicación y presentación

- [x] 3.1 Crear `UpdateAlumnoUseCase` y `AlumnoModificadoResult` con el flujo de lectura, unicidad, preparación del email, modificación y auditoría (HU 18, Solicitud de edición de Alumno y Actualización atómica del Alumno y su Usuario).
- [x] 3.2 Crear `UpdateAlumnoDto` reutilizando las validaciones y transformaciones del alta y excluyendo `profesorId` (HU 18, Solicitud de edición de Alumno).
- [x] 3.3 Exponer y documentar `PUT /api/alumnos/{id}` con `alumno:editar`, registrar el caso de uso en el módulo y conservar los códigos de error vigentes (HU 18, Solicitud de edición de Alumno).
- [x] 3.4 Asignar de forma aditiva `alumno:editar` a Administrador en la carga inicial, sin crear permisos ni ampliar otros roles (HU 18, Solicitud de edición de Alumno).

## 4. Nómina

- [x] 4.1 Ampliar la proyección de la nómina con `fechaIngreso` y `observaciones`, incluidos el tipo de proyección, el resultado, el mapper, la consulta, el contrato y Swagger, sin cambiar filtros, orden, paginación ni permiso (HU 18, Datos editables en la nómina de alumnos; HU 25).

## 5. Verificación

- [x] 5.1 Cubrir `Alumno.modificarDatos` y la unicidad de documento en pruebas unitarias de dominio (ALUM-MOD-04, ALUM-MOD-05, ALUM-MOD-07 y ALUM-MOD-10).
- [x] 5.2 Cubrir la orquestación de `UpdateAlumnoUseCase` con dobles de los puertos, incluidos los campos opcionales y los errores semánticos (ALUM-MOD-02, ALUM-MOD-05, ALUM-MOD-06, ALUM-MOD-10 y ALUM-MOD-14).
- [x] 5.3 Cubrir el contrato HTTP y la persistencia real en `test/integration/hu-18-modificar-alumno.spec.ts`: nómina, edición, obligatorios, profesor inmutable, bajas, autorización, auditoría y concurrencia (ALUM-MOD-01 a ALUM-MOD-14).
- [x] 5.4 Actualizar los dobles del puerto y las expectativas de nómina y carga inicial afectadas por los nuevos campos y el permiso `alumno:editar`.
