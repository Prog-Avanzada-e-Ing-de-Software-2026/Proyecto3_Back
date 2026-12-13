## Context
Las fechas históricas y las bajas son parte de los ejemplos. El endpoint de registro fija la fecha al finalizar.
## Goals / Non-Goals
Cargar las identidades y sus planes y entrenamientos en desarrollo. Los escenarios de reasignación y finalización parten del estado inicial y se ejecutan por separado.
## Decisions
Reutilizar los datos E01–E50 de las pruebas, ubicando el conjunto compartido en los datos del seed. Resolver las referencias de catálogo existentes y dividir los historiales entre planes sucesivos válidos. Preparar credenciales locales según la convención de personas y documentar los usuarios, dependencias y la fecha de referencia. Una única transacción usa las entidades, auditoría, roles y hasher existentes. La excepción de acceso ORM se acota a este seed y debe quedar registrada en AGENTS.md. Usar los endpoints de registro impediría reproducir el historial fechado. No se requieren migraciones.
## Risks / Trade-offs
Un choque de identidad o una carga parcial debe abortar sin adoptar personas ni sobrescribir datos. La sesión en curso pertenece al formulario hasta su finalización. Documentar cómo probarla con la fecha de referencia.
## Verification
Validar con PostgreSQL los conteos, marcas, vínculos, baja, fechas límite, reejecución y rollback. Consultar el resultado con los tres endpoints.
