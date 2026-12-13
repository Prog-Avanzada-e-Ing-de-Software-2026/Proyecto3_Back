import { MikroOrmModule } from '@mikro-orm/nestjs';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import type { Page } from '../../src/common/application/pagination/page.interface.js';
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../../src/common/application/storage/object-storage.interface.js';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { leerConfiguracionSesion } from '../../src/modules/auth/infrastructure/config/jwt-config.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import type { EjercicioListadoResult } from '../../src/modules/catalogo/ejercicios/application/results/ejercicio-listado.result.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { EjerciciosModule } from '../../src/modules/catalogo/ejercicios/ejercicios.module.js';
import { Material } from '../../src/modules/catalogo/materiales/domain/entities/material.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';
import { cerrarS3Mock, iniciarS3Mock } from '../support/s3mock.js';
import type { EntornoS3Mock } from '../support/s3mock.js';

const RUTA = '/api/ejercicios';
const FECHA_ALTA = new Date('2026-01-01T12:00:00Z');
// Un PNG de un píxel alcanza para comprobar el tipo de contenido y los bytes descargados.
const FOTO_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwSpkGAAH4AS3k7SvZAAAAAElFTkSuQmCC',
  'base64',
);

describe('Consultar ejercicios | Integración HTTP', () => {
  let postgres: EntornoPostgres;
  let s3mock: EntornoS3Mock;
  let app: INestApplication;
  let actor: Usuario;
  let cookie: string;
  let fuerza: CategoriaEjercicio;
  let movilidad: CategoriaEjercicio;
  let unidad: Unidad;

  beforeAll(async () => {
    // Los contenedores se comparten dentro de la suite. Las migraciones aplican
    // al PostgreSQL temporal las mismas restricciones que usa la aplicación.
    postgres = await iniciarPostgres();
    await postgres.orm.migrator.up();
    s3mock = await iniciarS3Mock();

    // Cargamos los módulos reales para pasar por el guard, el endpoint y el repositorio.
    const modulo = Test.createTestingModule({
      imports: [
        MikroOrmModule.forRoot(
          configuracionOrm(postgres.container, { allowGlobalContext: false }),
        ),
        AuthModule,
        EjerciciosModule,
      ],
    });
    // El módulo de storage lee el entorno al compilarse. Después lo restauramos
    // porque el cliente S3 ya quedó configurado con el endpoint temporal.
    for (const [nombre, valor] of Object.entries(s3mock.variables)) {
      vi.stubEnv(nombre, valor);
    }
    try {
      app = (await modulo.compile()).createNestApplication();
    } finally {
      vi.unstubAllEnvs();
    }

    app.use(cookieParser());
    app.useGlobalPipes(crearValidationPipe());
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.setGlobalPrefix('api');
    await app.init();
  }, 180_000);

  afterAll(async () => {
    // Primero se cierran las conexiones de Nest. Los dos contenedores se detienen
    // incluso si el cierre de la aplicación falla o el arranque quedó a medias.
    try {
      await app?.close();
    } finally {
      await Promise.all([
        postgres && cerrarPostgres(postgres),
        s3mock && cerrarS3Mock(s3mock),
      ]);
    }
  });

  beforeEach(async () => {
    // Los ejemplos reconstruyen el catálogo para que el orden de ejecución
    // no altere qué ejercicios o permisos encuentra cada consulta.
    await vaciarTablas(postgres.orm);
    const em = postgres.orm.em.fork();
    fuerza = em.create(CategoriaEjercicio, {
      nombre: 'Fuerza',
      createdAt: FECHA_ALTA,
    });
    movilidad = em.create(CategoriaEjercicio, {
      nombre: 'Movilidad',
      createdAt: FECHA_ALTA,
    });
    unidad = em.create(Unidad, {
      nombre: 'Repeticiones',
      createdAt: FECHA_ALTA,
    });

    const permiso = Permiso.crear({
      nombre: NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    });
    permiso.createdAt = FECHA_ALTA;
    const rol = Rol.crear({ nombre: 'Alumno', permisos: [permiso] });
    rol.createdAt = FECHA_ALTA;
    actor = Usuario.crear({
      email: 'alumno@example.test',
      passwordHash: 'hash',
      rol,
    });
    actor.createdAt = FECHA_ALTA;
    em.persist([permiso, rol, actor]);
    await em.flush();

    // Firmamos la cookie con la misma configuración que usa el guard para probar
    // el acceso al catálogo sin repetir el flujo de login en cada ejemplo.
    const config = leerConfiguracionSesion();
    const token = await app
      .get(JwtService)
      .signAsync(
        { sub: actor.id, tipo: 'access' },
        { secret: config.secretoAccess, expiresIn: config.ttlAccess },
      );
    cookie = `access=${token}`;
  });

  async function listar(query: Record<string, string | number> = {}) {
    // Comparte la solicitud autenticada de los escenarios exitosos. Las pruebas
    // de validación hacen su propia solicitud para comprobar el estado 400.
    const response = await request(app.getHttpServer())
      .get(RUTA)
      .set('Cookie', cookie)
      .query(query)
      .expect(200);

    return response.body as Page<EjercicioListadoResult>;
  }

  it('[CAT-EJERCICIO-01] Consultar los datos de ejercicios con y sin campos opcionales', async () => {
    // La base guarda la clave devuelta por el adaptador real. Por eso la prueba
    // puede verificar tanto la proyección HTTP como la descarga del objeto.
    const storage = app.get<IObjectStorage>(OBJECT_STORAGE);
    const foto = await storage.upload({
      key: 'ejercicios/foto.png',
      body: FOTO_PNG,
      contentType: 'image/png',
    });
    const em = postgres.orm.em.fork();
    const material = em.create(Material, {
      nombre: 'Máquina',
      createdAt: FECHA_ALTA,
    });
    const conOpcionales = em.create(Ejercicio, {
      nombre: 'Extensión de piernas',
      categoria: fuerza,
      unidad,
      material,
      descripcion: 'Extender las piernas con control',
      foto,
      createdAt: FECHA_ALTA,
    });
    const sinOpcionales = em.create(Ejercicio, {
      nombre: 'Sentadilla',
      categoria: fuerza,
      unidad,
      createdAt: FECHA_ALTA,
    });
    await em.flush();

    const pagina = await listar();

    expect(pagina.items).toEqual([
      {
        id: conOpcionales.id,
        nombre: 'Extensión de piernas',
        categoria: 'Fuerza',
        unidad: 'Repeticiones',
        material: 'Máquina',
        descripcion: 'Extender las piernas con control',
        foto: expect.any(String),
      },
      {
        id: sinOpcionales.id,
        nombre: 'Sentadilla',
        categoria: 'Fuerza',
        unidad: 'Repeticiones',
        material: null,
        descripcion: null,
        foto: null,
      },
    ]);

    // La presencia de una URL no alcanza para probar que apunta a la foto correcta.
    // Se solicita esa URL y se comparan tipo de contenido y bytes del PNG.
    const url = new URL(pagina.items[0]!.foto!);
    expect(url.origin).toBe(s3mock.variables.AWS_ENDPOINT_URL_S3);
    expect(url.searchParams.get('X-Amz-Signature')).toBeTruthy();
    const imagen = await fetch(url);
    expect(imagen.status).toBe(200);
    expect(imagen.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await imagen.arrayBuffer())).toEqual(FOTO_PNG);
  });

  describe('Buscar por nombre y filtrar por categoría', () => {
    beforeEach(async () => {
      // Hay dos coincidencias por nombre en categorías distintas y un tercer
      // ejercicio que solo coincide por categoría. Así se comprueba la intersección.
      const em = postgres.orm.em.fork();
      em.create(Ejercicio, {
        nombre: 'Extensión de piernas',
        categoria: fuerza,
        unidad,
        createdAt: FECHA_ALTA,
      });
      em.create(Ejercicio, {
        nombre: 'Sentadilla',
        categoria: fuerza,
        unidad,
        createdAt: FECHA_ALTA,
      });
      em.create(Ejercicio, {
        nombre: 'Extensión de espalda',
        categoria: movilidad,
        unidad,
        createdAt: FECHA_ALTA,
      });
      await em.flush();
    });

    it('[CAT-EJERCICIO-02] Buscar ejercicios por nombre sin distinguir mayúsculas ni acentos', async () => {
      const pagina = await listar({ nombre: 'EXtension' });

      expect(pagina.items.map(({ nombre }) => nombre)).toEqual([
        'Extensión de espalda',
        'Extensión de piernas',
      ]);
    });

    it.each([
      {
        filtro: 'categoría',
        esperados: ['Extensión de piernas', 'Sentadilla'],
      },
      { filtro: 'nombre y categoría', esperados: ['Extensión de piernas'] },
    ] as const)(
      'aplica el filtro de $filtro',
      async ({ filtro, esperados }) => {
        // El término lleva espacios, mayúsculas y ninguna tilde para cubrir
        // la normalización del nombre en la consulta real a PostgreSQL.
        const filtros = {
          categoría: { categoriaId: fuerza.id },
          'nombre y categoría': {
            nombre: ' EXtension ',
            categoriaId: fuerza.id,
          },
        };
        const pagina = await listar(filtros[filtro]);

        expect(pagina.items.map(({ nombre }) => nombre)).toEqual(esperados);
      },
    );
  });

  it('[CAT-EJERCICIO-03] Paginar los ejercicios vigentes de a diez', async () => {
    const em = postgres.orm.em.fork();
    const nombres = Array.from(
      { length: 12 },
      (_, index) => `Ejercicio ${String(index + 1).padStart(2, '0')}`,
    );
    // Insertar en orden inverso permite detectar si el listado ordena por alta
    // o por nombre. El ejercicio dado de baja quedaría primero si se incluyera.
    for (const nombre of [...nombres].reverse()) {
      em.create(Ejercicio, {
        nombre,
        categoria: fuerza,
        unidad,
        createdAt: FECHA_ALTA,
      });
    }
    em.create(Ejercicio, {
      nombre: 'Ejercicio 00 dado de baja',
      categoria: fuerza,
      unidad,
      createdAt: FECHA_ALTA,
      deletedAt: new Date('2026-01-02T12:00:00Z'),
      deletedById: actor.id,
    });
    await em.flush();

    const primera = await listar();
    const segunda = await listar({ page: 2 });

    expect(primera).toMatchObject({ page: 1, limit: 10, totalPages: 2 });
    expect(segunda).toMatchObject({ page: 2, limit: 10, totalPages: 2 });
    expect(primera.items.map(({ nombre }) => nombre)).toEqual(
      nombres.slice(0, 10),
    );
    expect(segunda.items.map(({ nombre }) => nombre)).toEqual(
      nombres.slice(10),
    );
  });

  it('[CAT-EJERCICIO-04] Devolver una página vacía cuando no hay coincidencias', async () => {
    // El catálogo tiene al menos un ejercicio para distinguir una búsqueda sin
    // coincidencias de un catálogo sin datos.
    const em = postgres.orm.em.fork();
    em.create(Ejercicio, {
      nombre: 'Sentadilla',
      categoria: fuerza,
      unidad,
      createdAt: FECHA_ALTA,
    });
    await em.flush();

    const pagina = await listar({ nombre: 'press banca' });

    expect(pagina).toEqual({ items: [], page: 1, limit: 10, totalPages: 0 });
  });

  describe('[CAT-EJERCICIO-05] Rechazar parámetros de consulta inválidos', () => {
    // Cada petición prueba un solo campo. Así el detalle del error identifica
    // la causa precisa, ya sea un valor fuera del rango o un filtro desconocido.
    it.each([
      ['categoriaId', 0],
      ['page', 0],
      ['nombre', ' 0'],
      ['nombre', '123'],
      ['nombreEjercicio', 'press banca'],
    ])('identifica el campo inválido %s con valor %j', async (campo, valor) => {
      const response = await request(app.getHttpServer())
        .get(RUTA)
        .set('Cookie', cookie)
        .query({ [campo]: valor })
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        errores: [{ campo, mensaje: expect.any(String) }],
      });
    });

    it('admite un término que combina letras y números', async () => {
      await listar({ nombre: 'Extension 12' });
    });
  });

  it('[CAT-EJERCICIO-09] Paginar las coincidencias por nombre de a diez', async () => {
    const em = postgres.orm.em.fork();
    const coincidencias = Array.from(
      { length: 15 },
      (_, index) => `Extensión ${String(index + 1).padStart(2, '0')}`,
    );
    const otros = Array.from(
      { length: 6 },
      (_, index) => `Sentadilla ${index + 1}`,
    );
    for (const nombre of [...coincidencias, ...otros]) {
      em.create(Ejercicio, {
        nombre,
        categoria: fuerza,
        unidad,
        createdAt: FECHA_ALTA,
      });
    }
    await em.flush();

    const primera = await listar({ nombre: 'ext' });
    const segunda = await listar({ nombre: 'ext', page: 2 });

    expect(primera).toMatchObject({ page: 1, limit: 10, totalPages: 2 });
    expect(segunda).toMatchObject({ page: 2, limit: 10, totalPages: 2 });
    expect(primera.items.map(({ nombre }) => nombre)).toEqual(
      coincidencias.slice(0, 10),
    );
    expect(segunda.items.map(({ nombre }) => nombre)).toEqual(
      coincidencias.slice(10),
    );
  });
});
