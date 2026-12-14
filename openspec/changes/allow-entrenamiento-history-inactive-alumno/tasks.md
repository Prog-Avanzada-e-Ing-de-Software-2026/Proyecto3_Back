# Tasks

## 1. Autorización y listado

- [x] 1.1 Ajustar `ConsultaEntrenamientosValidator` para autorizar según titularidad y asignación, conservando el rechazo si el titular no existe. Probar que un Profesor asignado puede consultar un Alumno dado de baja y que otro Profesor recibe un rechazo (Autorizar las consultas de entrenamientos, HU 9, RN-35).
- [x] 1.2 Inyectar `FindAlumnoByIdIncluyendoBajaUseCase` en `ListEntrenamientosUseCase`. Adaptar la prueba de orquestación que verifica que un actor ajeno no llega a ejecutar la consulta de historial (Autorizar las consultas de entrenamientos, HU 9, RN-29 y RN-35).

## 2. Contrato y documentación de dominio

- [x] 2.1 Retirar la prueba anterior de rechazo y verificar el acceso autorizado en integración HTTP con PostgreSQL. Verificar `200` en historial y detalle para el Profesor asignado y `403` para un Profesor ajeno. Verificar el rechazo al titular con perfil inactivo y comprobar que los entrenamientos conservan identidad y contenido (Autorizar las consultas de entrenamientos, HU 9, RN-29, RN-34 y RN-35).
- [x] 2.2 Actualizar el criterio de la HU 9 sobre baja del titular y sustituir el caso que esperaba el rechazo del Profesor asignado. Comprobar que el criterio y la prueba HTTP reflejen el acceso durante la baja (Autorizar las consultas de entrenamientos, HU 9, RN-29, RN-34 y RN-35).
- [x] 2.3 Ejecutar la validación estricta de OpenSpec, `yarn check:docs`, `yarn typecheck`, `yarn lint`, `yarn test` y `yarn test:e2e`. Confirmar que la cobertura vigente de última carga y acceso propio pasa (Autorizar las consultas de entrenamientos, HU 9 y HU 10).
