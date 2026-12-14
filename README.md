# Proyecto 3 — Backend de gestión de gimnasio

Backend del MVP de una aplicación de gestión de gimnasio: los profesores arman
planes de entrenamiento y los alumnos registran sus entrenamientos.

Proyecto académico de **Ingeniería y Calidad de Software 2026** — Facultad
Regional de Villa María, Ingeniería en Sistemas de Información (Grupo 10).

El sistema se especifica antes de implementarse: cada funcionalidad nace como un
cambio de OpenSpec aprobado y se traza a las 32 reglas de negocio vigentes
(`RN-01`..`RN-42`, con identificadores discontinuos) y a las 26 historias de
usuario vigentes (`HU 1`, `HU 3`..`HU 25`, `HU 30` y `HU 31`) del dominio.

## Stack

| Área | Tecnología |
| --- | --- |
| Framework | NestJS 12 |
| Lenguaje | TypeScript estricto (ESM, `nodenext`) |
| Persistencia | MikroORM 7 + PostgreSQL 18 |
| Validación | `class-validator` + `class-transformer` (DTO) |
| Documentación de API | `@nestjs/swagger` |
| Pruebas | Vitest 4 + Testcontainers |
| Lint y formato | oxlint (type-aware) + Prettier |
| Runtime y gestor de paquetes | Node.js 24 + Yarn 4.18.1 |
| Especificación | OpenSpec |

## Documentación

| Documento | Contenido |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Guía operativa: flujo de trabajo, arquitectura, comandos y convenciones |
| [`docs/dominio/Analisis de dominio.md`](docs/dominio/Analisis%20de%20dominio.md) | Lenguaje ubicuo y modelo del dominio (bounded context «Entrenamiento») |
| [`docs/dominio/Reglas de negocio.md`](docs/dominio/Reglas%20de%20negocio.md) | Fuente de verdad de las reglas de negocio vigentes |
| [`docs/dominio/User Stories.md`](docs/dominio/User%20Stories.md) | 26 historias de usuario vigentes con criterios de aceptación |
| [`docs/dominio/Agregados y entidades.md`](docs/dominio/Agregados%20y%20entidades.md) | Agregados, entidades y value objects |
| [`docs/dominio/Decisiones abiertas.md`](docs/dominio/Decisiones%20abiertas.md) | Decisiones pendientes (`D-nn`, `DW-nn`) |
| [`docs/agreements/arquitectura.md`](docs/agreements/arquitectura.md) | Estructura de carpetas, capas y límites entre módulos |
| [`docs/agreements/testing.md`](docs/agreements/testing.md) | Estrategia de pruebas por capa |
| [`docs/agreements/buenas_practicas.md`](docs/agreements/buenas_practicas.md) | Contratos HTTP, persistencia, logging y ramas |
| [`openspec/`](openspec) | Especificaciones vigentes y cambios propuestos |

## Requisitos previos

Antes de comenzar, asegurate de tener instalado:

- **Node.js 24 o superior** ([descargar](https://nodejs.org/))
- **Yarn 4.18.1** (se habilita con `corepack enable`)
- **PostgreSQL 18** local o un servicio gestionado
- **Git** ([descargar](https://git-scm.com/))
- **Docker** solo si vas a correr los tests de integración con Testcontainers
  ([Docker Desktop](https://www.docker.com/products/docker-desktop/))

Verificá las versiones:

```bash
node --version    # v24.x.x o superior
yarn --version    # 4.18.1
psql --version    # psql (PostgreSQL) 18.x (si usás una instalación local)
docker --version  # solo para los tests de integración
```

El proyecto está fijado con `packageManager` y `engines` en `package.json`: una
versión distinta de Node o Yarn produce instalaciones y builds distintos a los
del CI.

## Puesta en marcha

### Paso 1: Clonar el repositorio

```bash
git clone https://github.com/Prog-Avanzada-e-Ing-de-Software-2026/Proyecto3_Back.git
cd Proyecto3_Back
```

### Paso 2: Instalar dependencias

```bash
corepack enable
yarn install
```

`yarn install` instala todo lo declarado en `package.json` y lo fija en
`yarn.lock`. Para instalar exactamente las versiones del lockfile sin
actualizarlo —lo que hace el CI— usá `yarn install --immutable`.

### Paso 3: Configurar variables de entorno

Copiá el archivo de ejemplo y completá los valores:

```bash
cp env.example .env
```

Contenido de `.env` para desarrollo local:

```dotenv
# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mi_proyecto
DB_USER=postgres
DB_PASSWORD=postgres

# Servidor
PORT=3000

# Conexión TLS con PostgreSQL (disable | prefer | require | verify-ca | verify-full)
PGSSLMODE=disable
```

Significado de cada variable:

| Variable | Uso | Valor por defecto en el código |
| --- | --- | --- |
| `DB_HOST` | Host de PostgreSQL | `localhost` |
| `DB_PORT` | Puerto de PostgreSQL | `5432` |
| `DB_NAME` | Nombre de la base de datos | `mi_proyecto` |
| `DB_USER` | Usuario de la base de datos | `postgres` |
| `DB_PASSWORD` | Contraseña del usuario | sin valor |
| `PGSSLMODE` | Modo TLS de la conexión; `pg` lo lee directo del entorno | sin valor |
| `PGCHANNELBINDING` | Canal binding de SCRAM (`disable` \| `prefer` \| `require`) | sin valor |
| `PORT` | Puerto HTTP del servidor | `3000` |
| `CORS_ALLOWED_ORIGINS` | Orígenes HTTP/HTTPS del frontend, separados por comas | vacío |

Las variables `DB_*` las consume `src/mikro-orm.config.ts`; `PORT` la consume
`src/main.ts`.

> **Importante:**
>
> - `.env` está en `.gitignore`: nunca lo subas al repositorio.
> - En producción usá credenciales propias del entorno y `PGSSLMODE=require`
>   cuando el proveedor de PostgreSQL lo exija.
> - Los valores de arriba son solo para desarrollo local.

### Orígenes permitidos (CORS)

Para permitir los orígenes del frontend, agregarlos en `.env` y reiniciar el backend:

```dotenv
CORS_ALLOWED_ORIGINS=https://app.example.com,https://admin.example.com:8443
```

Un origen incluye esquema, host y puerto no predeterminado, sin una ruta,
consulta ni comodines. Un valor inválido impide el arranque. Con
`NODE_ENV=production`, solo se permiten los orígenes configurados; fuera de
producción, también se permiten `localhost`, `127.0.0.1` y `[::1]` desde cualquier
puerto, sin configuración adicional.

Para enviar cookies desde un origen permitido, el frontend debe usar
`credentials: 'include'` (o la opción equivalente de su cliente HTTP).
CORS no modifica la política `SameSite` de las cookies ni la autenticación.

### Consultas de entrenamientos

- `GET /api/alumnos/me` devuelve el perfil de Alumno activo de la sesión.
- `GET /api/entrenamientos/historial/:alumnoId` lista el historial propio o de un alumno asignado. Acepta `fechaDesde` y `fechaHasta` en formato `YYYY-MM-DD` de Argentina, además de `page` y `limit`.
- `GET /api/entrenamientos/:entrenamientoId` devuelve el detalle autorizado y las fotos firmadas.
- `GET /api/entrenamientos/ultima-carga/:ejercicioId` devuelve la última carga del Alumno de la sesión o `{ "ultimaCarga": null }` si todavía no realizó ese ejercicio.

Para habilitar las lecturas, un administrador agrega `entrenamiento:consultar`
al rol Alumno o Profesor mediante `PUT /api/roles/:id/permisos`. El cuerpo
`{ "permisos": [...] }` incluye el conjunto completo de permisos del rol.

### Almacenamiento de objetos

El catálogo de ejercicios y el detalle de entrenamiento firman las fotos
con el almacenamiento de objetos. La API y los seeds que arrancan el módulo
principal requieren la configuración S3 al iniciar.

Cuando un módulo necesite almacenamiento, debe importar explícitamente
`ObjectStorageModule` desde
`src/common/infrastructure/storage/object-storage.module.ts` e inyectar el token
`OBJECT_STORAGE` con el contrato `IObjectStorage`, definidos en
`src/common/application/storage/object-storage.interface.ts`.
El SDK permanece encapsulado en infraestructura; no se inyecta en aplicación.

El entorno del backend que importe ese módulo debe proporcionar:

```dotenv
AWS_ENDPOINT_URL_S3="https://your-branch-storage-endpoint.example"
AWS_ACCESS_KEY_ID="replace-with-your-neon-key-id"
AWS_SECRET_ACCESS_KEY="replace-with-your-neon-secret"
AWS_REGION="us-east-1"
S3_BUCKET="assets"
```

Estos valores son ejemplos: usar el endpoint, las credenciales, la región y el
bucket del entorno correspondiente. No hay región ni bucket predeterminados.
Las cinco variables son obligatorias al inicializar el módulo; las ausentes,
vacías o un endpoint que no sea una URL HTTP/HTTPS producen un error con los
nombres afectados, sin mostrar sus valores. Se reutiliza la carga de `dotenv`
existente; no se debe guardar ni enviar la clave secreta al frontend.

El bucket debe existir previamente. Inicializar el módulo no contacta a Neon,
crea buckets ni genera credenciales. Usa un único cliente S3 con
`forcePathStyle: true` y libera sus recursos al cerrar el módulo NestJS.

| Operación del contrato               | Entrada                                        | Resultado                                                                     |
| ------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `upload({ key, body, contentType })` | Clave, bytes `Uint8Array` y tipo de contenido  | Clave, una vez confirmada la subida                                           |
| `delete(key)`                        | Clave dentro del bucket configurado            | Sin resultado; repetir la eliminación de un objeto ausente es válido según S3 |
| `getReadUrl(key, expiresIn)`         | Clave y vigencia entera de 1 a 604800 segundos | URL firmada de lectura; 3600 segundos equivalen a una hora                    |

Firmar una URL no descarga ni comprueba la existencia del objeto. El listado
firma enlaces con vigencia de una hora. La URL vence y debe mantenerse fuera
de la persistencia y los logs. `Ejercicio.foto` conserva la clave del objeto.

### Consultar ejercicios

`GET /api/ejercicios` exige `ejercicio:consultar` y acepta `nombre`, `categoriaId`,
`page` y `limit` como parámetros opcionales. La búsqueda por nombre ignora
mayúsculas y tildes. Sin filtros, la consulta incluye todos los ejercicios
vigentes y devuelve 10 por página de forma predeterminada.

El seed de identidad registra `ejercicio:consultar` en el catálogo de permisos.
Para habilitar el listado a un rol, agregalo mediante la operación de reemplazo
de permisos e incluí en la solicitud los permisos que el rol ya tiene.

Las vigencias inválidas producen `RangeError` antes de firmar. Los fallos del
proveedor o firmador se traducen a `ObjectStorageError`, con `operation` y una
causa interna (`cause`). Su mensaje no incluye credenciales ni URLs firmadas:
no serializar ni registrar indiscriminadamente la causa. El adaptador no los
convierte en errores HTTP ni los oculta como resultados vacíos.

Las pruebas de estos componentes usan dobles de las dependencias externas y no
requieren credenciales ni acceso a Neon. No demuestran una integración real con
el proveedor.

### Envío de correo

Auth importa `MailModule` para enviar el enlace de restauración. El arranque
valida estas variables, pero no conecta con SMTP hasta el primer envío.
Configure el `.env` de cada entorno:

```dotenv
# SMTP
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_PASSWORD=

# Mail
MAIL_FROM_EMAIL=
MAIL_FROM_NAME=
```

`SMTP_SECURE=true` usa TLS desde el inicio (normalmente puerto 465).
`SMTP_SECURE=false` exige STARTTLS (normalmente puerto 587); no permite enviar
en claro. Deben usarse los valores del proveedor y un remitente autorizado.
Un envío exitoso indica que el servidor SMTP aceptó el mensaje, no que llegó
al buzón.

### Restauración de contraseña

```dotenv
# Ejemplo para desarrollo; no hay valor por defecto.
AUTH_RESTORACION_TTL_SEGUNDOS=1200
AUTH_RESTORACION_URL_FRONTEND=http://localhost:4200/restaurar-contrasena
```

La vigencia es un entero positivo en segundos. La URL es la pantalla pública
del frontend y debe usar HTTPS, salvo en loopback para desarrollo y pruebas.
El backend agrega `token` al enlace; el frontend debe evitar compartirlo en
analítica o referencias (`Referrer-Policy: no-referrer`).

1. `POST /api/auth/password-reset/request` con `{ "email": "..." }` devuelve
   `202` sin confirmar si existe la cuenta ni garantizar el envío.
2. Abrir el enlace no lo consume. La pantalla envía `{ "token": "...",
   "newPassword": "..." }` a `POST /api/auth/password-reset/confirm`. Un `204`
   confirma el cambio; no inicia sesión.

El nuevo plazo solo afecta enlaces emitidos a partir del cambio de
configuración. El despacho y sus límites son locales a cada instancia; el
trabajo pendiente no sobrevive un reinicio. En despliegues con varias
réplicas, aplicar también límites de admisión en el punto de entrada común.

### Paso 4: Preparar PostgreSQL

La aplicación necesita un servidor **PostgreSQL 18** accesible con las
credenciales del `.env`. Sirve cualquiera de estas dos opciones:

- **Instalación local** de PostgreSQL 18 ([descargar](https://www.postgresql.org/download/)).
- **Servicio gestionado** (Neon, Supabase, Railway, Render, etc.), que además
  entrega las credenciales y el modo TLS.

Creá la base de datos y completá `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y
`DB_PASSWORD` con esos datos:

```sql
-- Ejemplo con psql contra una instancia local
CREATE DATABASE mi_proyecto;
```

Si el proveedor te da una cadena de conexión del tipo
`postgresql://usuario:clave@host:5432/base?sslmode=require`, no la pegues en
`.env`: separá sus partes en las variables `DB_*` y poné `PGSSLMODE=require`.

Verificá que la aplicación llega a la base:

```bash
yarn db:debug               # muestra la configuración resuelta de la conexión
yarn db:migration:pending   # sí conecta: consulta el estado de las migraciones
```

Si alguno de los dos falla, el problema está en el `.env` o en el acceso de red
al servidor, no en el código.

> **Ojo con los valores vacíos:** `env.example` trae las variables sin valor a
> propósito. `DB_PORT=` vacío se convierte en `0` al leerlo, así que completá
> todas las variables en lugar de dejar solo las que creas necesarias.

### Paso 5: Ejecutar migraciones

Las migraciones crean el esquema (tablas, relaciones e índices). Viven en
`src/migrations` y se ejecutan contra la base configurada en `.env`:

```bash
yarn db:migration:up
```

Comandos disponibles:

```bash
yarn db:migration:pending   # migraciones pendientes
yarn db:migration:list      # historial de migraciones ejecutadas
yarn db:migration:create    # crear una migración vacía
yarn db:migration:down      # revertir la última migración
yarn db:migration:check     # comparar el esquema con las entidades
yarn db:debug               # diagnóstico de la conexión y la configuración
```

> **Estado actual:** el repositorio todavía no contiene migraciones. La primera
> se agrega junto con el cambio de OpenSpec que introduzca la primera entidad; en
> ese momento `yarn db:migration:up` crea el esquema y deja de ser un no-op.

Nunca edites una migración ya aplicada: creá una nueva. Los cambios de esquema
siempre van por migración y nunca por `schema:update`.

### Paso 6: Levantar el servidor

Modo desarrollo, con recarga automática:

```bash
yarn start:dev
```

Modo depuración (`--inspect` en el puerto 9229):

```bash
yarn start:debug
```

Modo producción, compilando primero:

```bash
yarn build
yarn start:prod
```

`yarn build` compila con el CLI de Nest a `dist/` y `yarn start:prod` ejecuta
`node dist/main`.

### Paso 7: Verificar que todo funciona

```bash
curl http://localhost:3000/
```

La respuesta esperada es `Hello World!`, que es el único endpoint expuesto hoy
(`GET /`, el de arranque de NestJS).

La documentación Swagger todavía no está publicada: `@nestjs/swagger` ya está
instalado, pero el `SwaggerModule` se registra en `src/main.ts` en el cambio de
OpenSpec que exponga el primer endpoint del dominio, y cada endpoint posterior se
documenta en el mismo cambio que lo crea. Cuando eso ocurra, la documentación
interactiva quedará disponible en `/api`.

### Paso 8: Ejecutar los tests

```bash
# Tests unitarios y de integración (requiere Docker)
yarn test

# Tests e2e (requiere PostgreSQL accesible, ver Paso 4)
yarn test:e2e

# Cobertura
yarn test:cov

# Modo watch
yarn test:watch
```

`yarn test` ejecuta tanto los tests unitarios como los de integración. Los
unitarios no necesitan Docker ni base de datos; las integraciones sí requieren
Docker para iniciar PostgreSQL temporal. La configuración global limita la
ejecución a dos workers para evitar saturar los contenedores y permite hasta 30
segundos por hook de preparación o cierre. Los tests conservan su límite
predeterminado de 5 segundos, salvo los que declaran uno propio. Este ajuste
también aplica a `yarn test:watch` y `yarn test:cov`; no requiere flags adicionales.

La suite e2e (`yarn test:e2e`) levanta la aplicación completa, así que necesita PostgreSQL
accesible con las credenciales de tu `.env`. Los tests de integración que
verifican persistencia, restricciones y transacciones usan **Testcontainers**:
levantan PostgreSQL 18 en un contenedor temporal y no tocan tu base de
desarrollo. Si Docker o PostgreSQL no están disponibles, la suite se reporta como
bloqueada; no se reemplaza por mocks, `skip` ni aserciones vacías.

## Calidad de código

Antes de cada commit:

```bash
yarn typecheck   # TypeScript sin emitir archivos
yarn lint        # oxlint type-aware sobre src/ y test/
yarn format      # Prettier sobre src/ y test/
yarn test        # Vitest
```

Además, el repositorio verifica que las referencias entre documentos no queden
rotas:

```bash
yarn check:docs
```

`oxlint` hace cumplir las guardas de arquitectura descritas en `AGENTS.md` §4:
sin ciclos entre módulos, sin `@nestjs/cqrs`, sin excepciones HTTP en
`src/modules/*/domain/**` y sin `any` explícito.

## Estructura del proyecto

```text
src/
├── main.ts                # bootstrap HTTP
├── app.module.ts          # módulo raíz
├── mikro-orm.config.ts    # configuración de MikroORM y migraciones
├── migrations/            # migraciones (se crean con cada cambio de esquema)
├── common/                # base auditable, filtro HTTP global, auditoría
└── modules/
    └── <capacidad>/       # alumnos, profesores, planes, entrenamientos, seguimiento, auth, catalogo
        ├── presentation/  # controllers y DTO
        ├── application/   # casos de uso (comandos y lecturas)
        ├── domain/        # entidades, value objects, reglas, puertos
        └── infrastructure/# repositorios y queries con MikroORM
test/                      # pruebas e2e
docs/                      # dominio y acuerdos del proyecto
openspec/                  # especificaciones y cambios
scripts/                   # gates de CI (reglas de negocio y referencias documentales)
```

La estructura de carpetas, las capas y la dirección permitida de dependencias se
detallan en `AGENTS.md` §5 y en `docs/agreements/arquitectura.md`.

## Flujo de trabajo

1. **Explorar** los specs existentes y la documentación de dominio.
2. **Proponer** un cambio de OpenSpec (`openspec new change <nombre-en-kebab-case>`)
   con `proposal`, `specs`, `design` y `tasks`.
3. **Validar** la planificación: `openspec validate <nombre> --strict`.
4. **Implementar** solo con aprobación explícita, en la rama
   `feature/<change-name>` creada desde `develop`.
5. **Verificar** con `yarn typecheck && yarn lint && yarn test` (y `yarn test:e2e`
   cuando el cambio toque HTTP o base de datos).
6. **Archivar** con `openspec archive <nombre>` cuando todas las tareas estén
   completas.

El repositorio sigue **GitFlow**: `main` conserva las versiones estables y
`develop` integra el trabajo; ninguna de las dos recibe commits directos. Los
commits siguen [Conventional Commits](https://www.conventionalcommits.org/) y
todo commit que implementa un cambio lleva el footer
`Refs: openspec/changes/<change-name>`.

El CI corre en cada push y pull request a `main` y `develop`:

| Workflow | Verificación |
| --- | --- |
| `ci` | `yarn typecheck`, `yarn lint`, tests unitarios y gate de cobertura de reglas (`scripts/check-rules.mjs`) |
| `docs` | `yarn check:docs`: cada referencia entre documentos debe existir |

Cada Pull Request declara las reglas que implementa en una línea
`Reglas: RN-01, RN-05`; el gate exige que cada regla declarada tenga al menos un
test que pase, identificado con el tag `[RN-nn]`. Con `workflow_dispatch` y
`enforce_all_rules` se exige el 100% de las reglas vigentes antes del despliegue final.

## Despliegue

El despliegue en producción usa el mismo artefacto que el modo producción local:
`yarn build` genera `dist/` y `yarn start:prod` ejecuta `node dist/main`.

### Requisitos del entorno

- **Node.js 24** y **Yarn 4.18.1** en el entorno de build.
- **PostgreSQL 18** accesible desde la aplicación (servicio gestionado del
  proveedor o instancia propia).
- Las variables de entorno del [Paso 3](#paso-3-configurar-variables-de-entorno)
  definidas en el panel del proveedor, nunca en el repositorio. En producción:
  - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` con las
    credenciales reales.
  - `PGSSLMODE=require` (o `verify-full`) si el proveedor exige TLS.
  - Las cinco variables de [almacenamiento de objetos](#almacenamiento-de-objetos)
    para servir las fotos del catálogo.
  - `PORT` solo si la plataforma no lo inyecta por su cuenta.

### Pasos

```bash
# 1. Instalar exactamente lo que fija el lockfile y compilar
yarn install --immutable
yarn build

# 2. Aplicar las migraciones pendientes sobre la base de producción
yarn db:migration:up

# 3. Arrancar el servidor
yarn start:prod
```

El orden importa: las migraciones se aplican **antes** de arrancar la versión
nueva, y `yarn db:migration:pending` sirve para confirmar qué se va a ejecutar.

Verificación posterior al despliegue:

```bash
curl https://<host-de-produccion>/
```

Una respuesta `Hello World!` con estado 200 confirma que el proceso está vivo y
que la conexión a PostgreSQL se estableció durante el arranque.

### Plataformas tipo PaaS (Heroku, Render, Railway)

El repositorio incluye un `Procfile` con el proceso web:

```text
web: yarn start:prod
```

Configuración habitual en el panel del proveedor:

| Ajuste | Valor |
| --- | --- |
| Build command | `yarn install --immutable && yarn build` |
| Start command | `yarn start:prod` (o lo que declare el `Procfile`) |
| Release / pre-deploy command | `yarn db:migration:up` |
| Variables de entorno | las del [Paso 3](#paso-3-configurar-variables-de-entorno) |
| Base de datos | PostgreSQL 18 como servicio gestionado del proveedor |

Si el proveedor no ofrece un paso de release, ejecutá `yarn db:migration:up`
como job previo al despliegue o desde un proceso de una sola ejecución con las
mismas variables de entorno.

### Alternativa: NestJS Mau

El proyecto incluye `@nestjs/mau` y el script `yarn deploy`, que despliega la
aplicación en AWS:

```bash
yarn deploy
```

Es una alternativa al despliegue manual; la configuración de la cuenta y de la
base de datos queda del lado de Mau y de AWS, y las variables de entorno se
cargan en el panel de Mau.

### Checklist antes de desplegar

- [ ] `yarn typecheck && yarn lint && yarn test` en verde.
- [ ] `yarn test:e2e` en verde si el cambio toca HTTP o base de datos.
- [ ] `yarn check:docs` en verde.
- [ ] `yarn db:migration:pending` revisado: se sabe qué migraciones se aplican.
- [ ] Ninguna migración ya aplicada fue editada.
- [ ] `.env` y cualquier credencial fuera del repositorio.
- [ ] `workflow_dispatch` del workflow `ci` con `enforce_all_rules` cuando
      corresponda al despliegue final.

El push, la creación del Pull Request, el merge y el despliegue son decisiones
del equipo: ninguna herramienta del repositorio las ejecuta por su cuenta.

## Autores

Grupo 10 — Ingeniería y Calidad de Software 2026, Facultad Regional de Villa
María:

- Correa, Valentín
- Gómez Ferrero, Andrés
- Letona, Mateo
- Liendo Ortiz, Agustín
- Wursten Gill, Santiago

## Comandos de seed

Ejecutar desde la raíz del proyecto con `yarn db:seed <nombre>`. Cada comando
compila el backend y utiliza la base configurada en `.env`; las migraciones deben
estar aplicadas antes de cargar datos. No hay un seed llamado `permisos`: los
permisos forman parte de `catalogo-identidad`.

| Comando | Qué carga | Requisitos específicos |
| --- | --- | --- |
| `yarn db:seed catalogo-identidad` | Catálogo de 45 permisos y roles iniciales; completa asignaciones faltantes y conserva las personalizadas | Migraciones aplicadas |
| `yarn db:seed usuario-inicial` | Administrador inicial; no restablece la contraseña si el email ya existe | Rol Administrador, `ADMIN_INICIAL_EMAIL` y `ADMIN_INICIAL_PASSWORD` |
| `yarn db:seed categorias-ejercicio` | 8 categorías de ejercicio | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` |
| `yarn db:seed materiales` | 3 materiales | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` |
| `yarn db:seed unidades` | 3 unidades | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` |
| `yarn db:seed objetivos-plan` | 5 objetivos de plan | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` |
| `yarn db:seed ejercicios` | 30 ejercicios y sus fotos | Administrador activo, categorías, materiales y unidades de la selección; configuración S3 |
| `yarn db:seed catalogo` | Categorías, materiales, unidades, objetivos y ejercicios, en orden | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` y configuración S3 |
| `yarn db:seed profesores` | 3 profesores ficticios y sus Usuarios | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` y rol Profesor |
| `yarn db:seed alumnos` | 10 alumnos ficticios y sus Usuarios | Administrador activo identificado por `ADMIN_INICIAL_EMAIL`, rol Alumno y profesores de la selección |
| `yarn db:seed personas` | Profesores y luego alumnos ficticios | Administrador activo identificado por `ADMIN_INICIAL_EMAIL` y roles Profesor y Alumno |
| `yarn db:seed planes` | 2 planes de demostración | Catálogo y personas de la selección ya cargados |

### Orden para una carga completa de demostración

Con la configuración de base, administrador y S3 preparada, ejecutar un comando
a la vez, esperando que termine correctamente antes del siguiente:

```bash
yarn db:migration:up
yarn db:seed catalogo-identidad
yarn db:seed usuario-inicial
yarn db:seed catalogo
yarn db:seed personas
yarn db:seed planes
```

Los comandos compuestos `catalogo` y `personas` ya incluyen sus seeds individuales;
no hace falta ejecutar ambos recorridos. Repetir `catalogo-identidad` incorpora
los permisos y las asignaciones faltantes a los roles iniciales, conservando los
permisos personalizados. Las asignaciones se derivan de las operaciones de cada
HU y de las consultas necesarias para realizarlas; no se asignan por cantidad.

| Rol | HU | Permisos necesarios |
| --- | --- | --- |
| Administrador | HU 16–21, 23–25, 30 y 31 | Altas, edición, baja, reactivación y nómina de alumnos y profesores; asignación de profesor. La nómina de alumnos usa `alumno:consultar-nomina`, mientras `alumno:consultar` corresponde a los alumnos asignados del Profesor. |
| Administrador | Fuera del alcance del MVP 1.0 | La administración del catálogo (ejercicios, categorías de ejercicio, materiales, unidades y objetivos de plan) quedó fuera del alcance del MVP. Los permisos y endpoints implementados se conservan; la consulta y selección de datos precargados sigue disponible en las funcionalidades del MVP. |
| Profesor | HU 1, 3–7 y 22 | Crear, consultar, editar y eliminar planes; consultar sus alumnos asignados, ejercicios y objetivos de plan. |
| Profesor | HU 9 y 11–13 | `entrenamiento:consultar`, conservando el control de alumno asignado. |
| Alumno | HU 3, 4 y 8–13 | `plan:consultar`, `ejercicio:consultar`, `entrenamiento:crear` y `entrenamiento:consultar`, conservando el control de titularidad. |

Los siete permisos de administración de roles y permisos ya existentes se
conservan en Administrador para los endpoints de autorización; no provienen de
una HU de gestión del gimnasio. HU 14 y 15 corresponden a autenticación y
restauración de contraseña y no requieren permisos de gestión.

Los controles de actividad y pertenencia siguen vigentes. Administrador no recibe
por defecto permisos de planes o entrenamientos. Repetir el seed no retira
concesiones manuales previas de ningún rol.
Revisar la base de destino antes de ejecutar cualquier carga y, para `catalogo` o
`ejercicios`, también el bucket y las credenciales de S3. Los detalles de
reintentos y datos ficticios se describen en las secciones siguientes.

## Carga inicial del catálogo

El cambio `seed-catalogo` incorpora cinco seeds independientes y uno compuesto. Solo estos seeds usan MikroORM directamente, como excepción autorizada a la arquitectura; los de identidad mantienen sus casos de uso.

Preparar primero las migraciones, los roles y el administrador inicial. `ADMIN_INICIAL_EMAIL` identifica al administrador activo que figurará en la auditoría; los seeds de catálogo no necesitan su contraseña ni crean un usuario sistema.

```bash
yarn db:migration:up
yarn db:seed catalogo-identidad
yarn db:seed usuario-inicial
yarn db:seed catalogo
```

También se pueden ejecutar por separado, en orden de dependencia:

```bash
yarn db:seed categorias-ejercicio
yarn db:seed materiales
yarn db:seed unidades
yarn db:seed objetivos-plan
yarn db:seed ejercicios
```

La carga contiene 8 categorías, 3 materiales, 3 unidades, 5 objetivos y 30 ejercicios con nombres traducidos e instrucciones españolas. Los datos y avisos del origen están en `src/seeder/data/README.md`. Las miniaturas se incluyen en el build: el seed no consulta GitHub durante la ejecución.

`catalogo` y `ejercicios` usan el bucket configurado para subir fotos. Cada ejercicio nuevo sube su foto bajo `ejercicios/seed/<id-origen>.jpg` y persiste esa clave. Reservar ese prefijo para la carga y confirmar destino y credencial antes de una ejecución real. Las imágenes conservan la atribución © Gym visual — https://gymvisual.com/ y no están cubiertas por MIT.

Repetir no modifica registros existentes ni vuelve a subir sus fotos. La comparación de nombres ignora mayúsculas; un nombre dado de baja provoca un error sin reactivarlo. Los renombres manuales requieren revisar el manifiesto antes de repetir la carga, pues no se mantiene una sincronización por ID externo. Ejecutar un solo seed a la vez.

Una falla se informa con salida no exitosa. S3 y PostgreSQL no comparten transacción: si una foto se subió pero falló su alta, el siguiente intento reutiliza su clave. Puede quedar un objeto huérfano; no se borra automáticamente. Revertir código no elimina datos ni fotos; cualquier limpieza exige revisión de referencias y autorización.

## Profesores y alumnos ficticios

Los seeds de demostración cargan 3 profesores y 10 alumnos, cada uno con su Usuario y rol. Los alumnos nuevos quedan asignados a los profesores activos de la selección. Estos seeds trabajan con el catálogo ya cargado.

Después de las migraciones y los seeds de identidad:

```bash
yarn db:seed catalogo-identidad
yarn db:seed usuario-inicial
yarn db:seed personas
```

También se pueden cargar por separado, profesores antes de alumnos:

```bash
yarn db:seed profesores
yarn db:seed alumnos
```

`ADMIN_INICIAL_EMAIL` debe identificar al administrador activo existente que figurará en la auditoría. Su contraseña solo se necesita para crear el administrador con `usuario-inicial`, no para los seeds de personas. No se crean roles ni actores ficticios automáticamente.

### Cuentas de demostración

Los datos son ficticios y están versionados en `src/seeder/data/personas.ts`. Conforme a los criterios de alta de alumnos y profesores de HU 16 y HU 17, **la contraseña inicial de cada cuenta es su documento**, guardada únicamente como hash Argon2id. Estas credenciales predecibles son para demostración, no para producción.

| Rol | Email | Documento / contraseña inicial |
| --- | --- | --- |
| Profesor | lucia.rios.profesor@example.test | 99000001 |
| Profesor | martin.sosa.profesor@example.test | 99000002 |
| Profesor | carla.vega.profesor@example.test | 99000003 |
| Alumno | ana.torres.alumno@example.test | 99100001 |
| Alumno | bruno.diaz.alumno@example.test | 99100002 |
| Alumno | camila.lopez.alumno@example.test | 99100003 |
| Alumno | diego.molina.alumno@example.test | 99100004 |
| Alumno | elena.castro.alumno@example.test | 99100005 |
| Alumno | facundo.perez.alumno@example.test | 99100006 |
| Alumno | gabriela.luna.alumno@example.test | 99100007 |
| Alumno | hugo.navarro.alumno@example.test | 99100008 |
| Alumno | ines.romero.alumno@example.test | 99100009 |
| Alumno | julian.silva.alumno@example.test | 99100010 |

Repetir no duplica pares, no restablece contraseñas y no sobrescribe nombres, asignaciones ni auditoría. La identidad se comprueba por documento, email, rol y vínculo del perfil; los conflictos, cuentas sin perfil y bajas requieren revisión y provocan un error, sin adopción ni reactivación automática. El documento es único dentro de cada tipo de perfil, no entre Profesor y Alumno.

Cada usuario se guarda junto con su perfil en una transacción; si falla ese perfil, también se revierte su usuario. Los pares previamente confirmados permanecen para permitir reintentos. No ejecutar cargas simultáneas. Revertir el código no borra personas ni cuentas: cualquier limpieza requiere revisar referencias y autorización.


## Planes de demostración

Con los seeds `catalogo` y `personas` ya cargados, ejecutar:

```bash
yarn db:seed planes
```

Carga dos planes de cuatro semanas para los alumnos ficticios Ana Torres y Elena Castro, con sus profesores asignados, movilidad, core, dos días de fuerza y sus prescripciones semanales. Los períodos son fijos: del 30 de noviembre al 27 de diciembre de 2026, y del 7 de diciembre de 2026 al 3 de enero de 2027.

La carga puede repetirse si los ejemplos no cambiaron. Un solapamiento distinto o una dependencia faltante cancela la carga sin reemplazar planes.

## Datos para probar el historial y la última carga

Con las migraciones aplicadas y los seeds `catalogo` y `personas` cargados en la base de demostración, compilá el backend y ejecutá el script con la configuración de esa base.

```sh
yarn build
node --env-file=.env.local test/manual/seed-entrenamientos.mjs
```

El script agrega 12 entrenamientos para Ana Torres y 2 para Bruno Díaz. Reutiliza los planes que cubren las fechas y crea planes históricos de demostración cuando hacen falta. Los registros incluyen series con peso positivo, cero y sin peso. La carga se puede repetir sin duplicar sesiones.

El rol Alumno requiere `entrenamiento:consultar` y `ejercicio:consultar`. El rol Profesor requiere `entrenamiento:consultar`. Lucía Ríos puede consultar a los dos alumnos asignados.

Para servir esos datos al frontend local, iniciá el backend con `node --env-file=.env.local dist/main.js`.

Con Ana, el historial muestra 10 entrenamientos en la primera página y 2 en la segunda. El filtro del 1 de junio de 2026 incluye ambos extremos del día. El rango del 3 al 4 de junio queda vacío. La última carga de «Sentadilla completa con barra» es del 2 de julio de 2026, aunque haya una sesión posterior con otros ejercicios. Con Bruno, el historial cabe en una sola página.

### Datos para probar el seguimiento (HU 11 a 13)

Las tres consultas requieren `entrenamiento:consultar`, además de un perfil activo
de Alumno titular o Profesor asignado. Retirar el permiso revoca el acceso incluso
con una sesión vigente; conservarlo no habilita consultar alumnos ajenos.

En la base de desarrollo, con las migraciones aplicadas, `ADMIN_INICIAL_EMAIL` debe corresponder al administrador activo. Para una base nueva, ejecutar en orden:

```sh
yarn db:seed catalogo-identidad
yarn db:seed usuario-inicial
yarn db:seed catalogo
yarn db:seed seguimiento
```

Si ya están cargados el administrador, los roles y el catálogo, alcanza con el último comando. El seed comprueba el lote al repetirlo. Si cambiaste una asignación o agregaste un entrenamiento durante una prueba, conservá esos datos o usá una base de demostración nueva para volver al escenario inicial.

Cada correo usa el nombre en minúsculas seguido de `@seguimiento.example.test`. La contraseña inicial es el documento.

| Cuenta | Documento | Estado inicial |
| --- | --- | --- |
| Juan | 99201001 | Profesor de Alex y Pedro |
| Marcos | 99201002 | Profesor de Ale |
| Laura | 99201003 | Profesora de Bruno |
| Alex | 99202001 | 50 entrenamientos finalizados |
| Pedro | 99202002 | 2 entrenamientos de sentadilla |
| Ale | 99202003 | 2 entrenamientos de press de banca |
| Lucas | 99202004 | Sin profesor y sin entrenamientos |
| Bruno | 99202005 | Dado de baja, con dos entrenamientos consultables por Laura |

Ingresá como `alex@seguimiento.example.test` y consultá del 11/06/2026 al 11/12/2026, inclusive. Para “Press de banca” seleccioná **Press de banca con barra**. El resultado inicial es 50 asistencias, 45 marcas y un récord de 100 kg × 8 del 2 de noviembre. Los otros nombres del catálogo son **Dominada**, **Sentadilla completa con barra** y **Press de hombros sentado con mancuernas** (ejercicio sin registros usado para el ejemplo “Press militar”).

Para SEG-COM-07, abrí el formulario de Alex y cargá una serie de press de banca de 120 kg × 8. Podés comprobar el historial antes de finalizar. Para reproducir exactamente la matriz, la hora del **servidor de pruebas** al finalizar debe ser el 11/12/2026 a las 18:00 de Argentina. El endpoint asigna ese instante. Al volver a consultar el mismo período, Alex tiene 51 asistencias, 46 marcas y el nuevo récord. La [matriz completa](docs/casos-de-prueba-seguimiento-final.md) contiene las fechas y resultados de cada caso.
