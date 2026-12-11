# Tasks

## 1. Dominio

- [x] 1.1 Completar `Alumno.reactivar()`: rechazar el perfil activo con `ALUMNO_ACTIVO`, desasignar al Profesor que no sigue activo y pasar `activo` a `true` sin tocar la auditoría (HU 24, Conservación condicional de la asignación de Profesor al reactivar un Alumno). Verificación: unitarias de dominio con Profesor activo, inactivo y ausente, y rechazo sin cambios; `yarn test src/modules/alumnos/domain`. Evidencia: `alumno.entity.reactivacion.spec.ts` con RED observado antes del cambio y 29 tests de dominio en verde.

## 2. Persistencia

- [x] 2.1 Agregar `findByIdIncluyendoBajaAisladoConProfesor` al puerto y al adaptador de Alumno, con el Profesor asignado cargado, lectura aislada y sin alterar los consumidores actuales (HU 24, Reactivación conjunta de Alumno y Usuario). Verificación: integración con PostgreSQL real que distingue ausencia de asignación de Profesor inactivo. Evidencia: casos de `alumnos-reactivar.spec.ts` con Profesor activo, inactivo y ausente.
- [x] 2.2 Definir `getEstadoAlumnoParaReactivacion` y `EstadoReactivacionAlumno` reutilizando las instantáneas de baja existentes (HU 24, Reactivación conjunta de Alumno y Usuario). Verificación: unitaria de la instantánea con y sin Profesor. Evidencia: `reactivate-alumno.use-case.spec.ts` compara la instantánea enviada al puerto.
- [x] 2.3 Implementar `reactivateWithUsuario` en el puerto y el adaptador con una sola transacción, bloqueo Profesor → Alumno → Usuario, comparación de la instantánea y escritura limitada a los campos preparados (HU 24, Reactivación conjunta de Alumno y Usuario). Verificación: integración con PostgreSQL real de éxito, estado cambiado sin escritura, reversión ante fallo y conflicto concurrente. Evidencia: `alumnos-reactivar.spec.ts` y `deactivateWithUsuario` sin cambios de comportamiento en la suite completa.

## 3. Aplicación

- [x] 3.1 Crear `AlumnoReactivadoResult` y `ReactivateAlumnoUseCase` con `exigirActor`, lecturas aisladas, captura de la instantánea, auditoría común, reintento acotado y conflicto final (HU 24, Reactivación conjunta de Alumno y Usuario y Conservación condicional de la asignación de Profesor al reactivar un Alumno). Verificación: unitarias de aplicación con dobles de los puertos sobre precedencia de errores, auditoría, reintento y conflicto. Evidencia: `reactivate-alumno.use-case.spec.ts`, 9 casos en verde.

## 4. Presentación y permisos

- [x] 4.1 Registrar el caso de uso en `AlumnosModule` y exponer `POST /api/alumnos/:id/reactivar` con permiso `alumno:reactivar`, actor de la sesión, sin cuerpo y documentación OpenAPI de `200`, `400`, `401`, `403`, `404` y `409` (HU 24, Reactivación conjunta de Alumno y Usuario). Verificación: integración HTTP de éxito y de cada rechazo representativo. Evidencia: `alumnos-reactivar.spec.ts` cubre `200`, `401`, `403`, `404`, `409` y la carrera concurrente.
- [x] 4.2 Agregar `alumno:reactivar` a los permisos iniciales de Administrador de forma aditiva e idempotente (HU 24, Permiso para reactivar Alumno). Verificación: test de la carga inicial que conserva los permisos preexistentes y no asigna el permiso a Profesor ni a Alumno. Evidencia: `seeder.spec.ts` con la lista de Administrador ampliada, la reconciliación aditiva y los roles Profesor y Alumno sin cambios.

## 5. Verificación e integración

- [x] 5.1 Ejecutar `openspec validate reactivate-alumno --strict`, `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e` y `yarn check:docs`, y revisar el diff completo contra la arquitectura y las reglas de negocio declaradas (HU 24). Verificación: resultados reales registrados, con los bloqueos de infraestructura informados y sin declarar verdes no ejecutados. Evidencia: validación OpenSpec en verde, `typecheck` sin errores, `lint` sin advertencias nuevas, `yarn test` 926/926, `yarn test:e2e` 107/107, `yarn build` correcto y `check:docs` con 172 referencias verificadas.
