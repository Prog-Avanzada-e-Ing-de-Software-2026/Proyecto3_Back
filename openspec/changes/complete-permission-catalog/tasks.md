# Tasks

## 1. Catálogo declarado y convención

- [x] 1.1 Para «Catálogo de permisos», observar RED y luego GREEN al incorporar las 33 claves de `design.md` a `NOMBRES_PERMISO`, conservando las siete actuales, el formato y los roles; verificar el conjunto exacto de 40 nombres, su unicidad y que los nuevos nombres requeridos no puedan renombrarse mediante el caso de uso público. Documentar en AGENTS.md §5.10 la excepción autorizada, sin editar las instrucciones globales.

## 2. Carga inicial compatible

- [x] 2.1 Para «Carga inicial del catálogo», observar RED y luego GREEN al ampliar solo `PERMISOS_INICIALES`, con descripciones en español; verificar igualdad de conjuntos con el catálogo y, mediante los arneses existentes y PostgreSQL aislado donde corresponda, primera carga, repetición, recuperación parcial y preservación exacta de roles y asignaciones personalizadas. No ejecutar seeds sobre bases del usuario.

## 3. Verificación integrada

- [x] 3.1 Verificar ambos requisitos con `yarn typecheck`, `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn check:docs` y `openspec validate complete-permission-catalog --strict`; registrar resultados reales y bloqueos, confirmar mediante diff que roles y asignaciones no cambiaron y realizar verificación independiente por riesgo de seguridad (item 2).

## Workflow follow-up

- Esperar aprobación explícita antes de implementar. La planificación y la implementación ocurren en turnos separados.
- Archivar únicamente con tareas completas, validación vigente y aprobación explícita, después de resolver el orden con `add-roles-permisos-endpoints`.

## Verification

- Rama: `feature/complete-permission-catalog`, creada desde `develop` en `fa32f3f`.
- RED observado: 38 pruebas fallidas y 9 aprobadas antes de ampliar constantes y seed.
- GREEN final focalizado: 3 archivos, 47 pruebas; PostgreSQL 18 temporal real para el seed. Los nuevos nombres quedan protegidos y sus descripciones siguen editables.
- `yarn typecheck`, `yarn lint`, `yarn build`, `yarn check:docs` y validación OpenSpec estricta: aprobados.
- `yarn test --maxWorkers=2`: 53 archivos y 390 pruebas aprobadas. La ejecución inicial sin limitar concurrencia se interrumpió por lentitud al levantar integraciones; la repetición completa limitada terminó correctamente.
- `yarn test:e2e`: 5 archivos y 57 pruebas aprobadas mediante un runner temporal externo que inicia PostgreSQL 18 con Testcontainers, aplica migraciones y provee variables DB del contenedor. El primer intento sin preparar esa base falló en el humo de login con 500 en lugar de 401; no se modificó la aplicación para ocultarlo.
- Todas las ejecuciones fijaron `DOTENV_CONFIG_PATH=/dev/null`; no se usó la base del usuario ni se ejecutó el seed fuera del entorno de pruebas.
- Verificador independiente (riesgo item 2): ambos requisitos satisfechos. Sus probes se ejecutaron por el padre tras el bloqueo del cargador SWC en sandbox. Confirmaron nombres exactos, seed inicial/repetido/parcial, asignaciones predeterminadas 7/0/0 y personalizadas intactas, rechazo de renombres, descripciones editables y duplicado normalizado. La comparación con la base se normalizó con Prettier para no confundir formato con cambios de lógica.
- RDD deshabilitado por configuración local: no se inició revisión nativa ni se cambió el switch.
- Verificación previa al commit solicitado: `yarn typecheck`, `yarn lint`, `yarn check:docs`, validación estricta y `yarn test --maxWorkers=2` aprobados (52 archivos, 388 pruebas en el árbol actual). El usuario confirmó además que probó el seed correctamente.
- Commit local autorizado por el usuario; sin push ni archivado. Risk: item 2 (catálogo de autorización; sin cambios de guards ni asignaciones).
