## 1. Datos y carga
- [x] 1.1 Registrar la excepción acotada y el seed seguimiento. Verificar el registro por nombre.
- [x] 1.2 Preparar identidades, catálogo, asignaciones y planes válidos. Verificar el acceso de cada actor según SEG-COM-01 y SEG-COM-03.
- [x] 1.3 Persistir el historial completo y documentar la sesión manual. Verificar E01–E50, récords, extremos y ausencia de la sesión en curso según SEG-COM-07.
- [x] 1.4 Verificar en PostgreSQL reejecución y rollback ante colisiones según el escenario de conflictos.
- [x] 1.5 Documentar el comando, credenciales de desarrollo, prerrequisitos y pruebas manuales. Ejecutar suites y validación estricta.

## Verificación

Pasaron 1312 pruebas de la suite general y 107 e2e. Las pruebas del seed verifican carga concurrente, historial, colisión y rollback en PostgreSQL. La integración HTTP verifica el login de Alex y sus tres consultas con los datos del seed. También pasaron build, typecheck, referencias documentales y validación estricta.
