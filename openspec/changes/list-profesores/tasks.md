# Tasks

## 1. Consulta de nómina

- [ ] 1.1 Implementar el DTO, el objeto `ListProfesoresQuery` y la factory que transforma `estado` en `activo` (HU 30, Búsqueda y paginación de la nómina de profesores). Verificación posterior de ambos estados, ausencia de filtro y estado inválido.
- [ ] 1.2 Implementar la consulta en `IProfesorRepository` y `MikroOrmProfesorRepository`, con email, recuento, bajas, búsqueda y paginación (HU 30, Nómina de profesores por estado y Búsqueda y paginación de la nómina de profesores). Verificación posterior con PostgreSQL de filtrado, recuento, paginación y usuarios dados de baja.
- [ ] 1.3 Conectar el caso de uso a `GET /api/profesores`, documentar su contrato en OpenAPI y sustituir la búsqueda provisional (HU 30, ambos requisitos). Verificación posterior de la respuesta paginada, página vacía y autorización por permiso.
- [ ] 1.4 Verificar que la nómina cuente también alumnos dados de baja que conservan la asignación (HU 21, HU 30, RN-27).
