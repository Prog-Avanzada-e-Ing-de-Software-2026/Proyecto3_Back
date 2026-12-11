import type { INestApplication } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ALTA, cookieDe } from '../support/baja-escenarios.js';
import type { EntornoPostgres } from '../support/postgres.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';

const ruta = '/api/alumnos/nomina';

describe('HU 25 — Casos de aceptación de la nómina de alumnos', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication;
  let admin: Usuario;
  let cookie: string;

  beforeAll(async () => {
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    const modulo = await Test.createTestingModule({
      imports: [
        MikroOrmModule.forRoot(
          configuracionOrm(entorno.container, { allowGlobalContext: false }),
        ),
        AlumnosModule,
      ],
    }).compile();
    app = modulo.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(crearValidationPipe());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  }, 180_000);

  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      if (entorno) await cerrarPostgres(entorno);
    }
  });

  beforeEach(async () => {
    await vaciarTablas(entorno.orm);
    const em = entorno.orm.em.fork();
    const rol = em.create(Rol, {
      nombre: 'Administrador',
      permisos: [
        NOMBRES_PERMISO.ALUMNO_CONSULTAR_NOMINA,
        NOMBRES_PERMISO.ALUMNO_ELIMINAR,
      ].map((nombre) => em.create(Permiso, { nombre, createdAt: ALTA })),
      createdAt: ALTA,
    });
    admin = Usuario.crear({
      email: 'administrador@gym.test',
      passwordHash: 'hash',
      rol,
    });
    admin.createdAt = ALTA;
    await em.persist(admin).flush();
    cookie = await cookieDe(admin);
  });

  async function crearAlumnos(
    datos: { nombre: string; conProfesor?: boolean; baja?: boolean }[],
  ) {
    const em = entorno.orm.em.fork();
    const usuario = (alias: string, rol: Rol) => {
      const cuenta = Usuario.crear({
        email: `${alias}@gym.test`,
        passwordHash: 'hash',
        rol,
      });
      cuenta.createdAt = ALTA;
      cuenta.createdById = admin.id;
      return cuenta;
    };
    const profesor = datos.some(({ conProfesor }) => conProfesor)
      ? Profesor.crear({
          usuario: usuario(
            'profesor',
            em.create(Rol, { nombre: 'Profesor', createdAt: ALTA }),
          ),
          nombre: 'Martín Pérez',
          fechaNacimiento: '1980-01-01',
          numeroDocumento: '100',
          numeroTelefono: '123',
          fechaIngreso: ALTA,
        })
      : null;
    if (profesor) {
      profesor.createdAt = ALTA;
      profesor.createdById = admin.id;
      em.persist(profesor);
    }
    const rolAlumno = em.create(Rol, { nombre: 'Alumno', createdAt: ALTA });
    const alumnos = datos.map(({ nombre, conProfesor, baja }, indice) => {
      const cuenta = usuario(`alumno-${indice}`, rolAlumno);
      const alumno = Alumno.crear({
        usuario: cuenta,
        nombre,
        fechaNacimiento: '2001-04-12',
        numeroDocumento: String(200 + indice),
        numeroTelefono: '456',
        fechaIngreso: ALTA,
        profesorAsignado: conProfesor ? profesor : null,
      });
      alumno.createdAt = ALTA;
      alumno.createdById = admin.id;
      if (baja) {
        alumno.darDeBaja();
        for (const entidad of [alumno, cuenta]) {
          entidad.updatedAt = ALTA;
          entidad.updatedById = admin.id;
          entidad.deletedAt = ALTA;
          entidad.deletedById = admin.id;
        }
      }
      return alumno;
    });
    await em.persist(alumnos).flush();
    return { alumnos, profesor };
  }

  const cliente = () => request(app.getHttpServer());

  async function consultar(
    query: Record<string, string | number | undefined> = {},
  ) {
    const { body } = await cliente()
      .get(ruta)
      .query(query)
      .set('Cookie', cookie)
      .expect(200);
    return body;
  }

  it('[HU-25] [ALUM-NOMINA-01] lista datos personales, profesor y estado de cada alumno', async () => {
    const { alumnos, profesor } = await crearAlumnos([
      { nombre: 'Ana García', conProfesor: true, baja: true },
      { nombre: 'Beatriz López' },
    ]);

    expect(await consultar()).toEqual({
      items: alumnos.map((alumno, indice) => ({
        id: alumno.id,
        nombre: alumno.nombre,
        numeroDocumento: alumno.numeroDocumento,
        numeroTelefono: alumno.numeroTelefono,
        fechaNacimiento: '2001-04-12',
        fechaIngreso: ALTA.toISOString(),
        observaciones: null,
        email: alumno.usuario.email,
        activo: indice === 1,
        profesorAsignado:
          indice === 0 ? { id: profesor?.id, nombre: 'Martín Pérez' } : null,
      })),
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  it.each(['true', 'false'])(
    '[HU-25] [ALUM-NOMINA-02] filtra por activo=%s',
    async (activo) => {
      const {
        alumnos: [alta, baja],
      } = await crearAlumnos([
        { nombre: 'Ana García' },
        { nombre: 'Beatriz López', baja: true },
      ]);
      const { items } = await consultar({ activo });

      expect(items).toEqual([
        expect.objectContaining({
          id: activo === 'true' ? alta.id : baja.id,
          activo: activo === 'true',
        }),
      ]);
    },
  );

  it.each(['true', 'false'])(
    '[HU-25] [ALUM-NOMINA-03] filtra por conProfesor=%s',
    async (conProfesor) => {
      const {
        alumnos: [asignado, libre],
        profesor,
      } = await crearAlumnos([
        { nombre: 'Ana García', conProfesor: true },
        { nombre: 'Beatriz López' },
      ]);
      const { items } = await consultar({ conProfesor });

      expect(items).toEqual([
        expect.objectContaining(
          conProfesor === 'true'
            ? {
                id: asignado.id,
                profesorAsignado: { id: profesor?.id, nombre: 'Martín Pérez' },
              }
            : { id: libre.id, profesorAsignado: null },
        ),
      ]);
    },
  );

  it('[HU-25] [ALUM-NOMINA-04] encuentra solo coincidencias parciales por nombre, sin distinguir mayúsculas ni tildes', async () => {
    const {
      alumnos: [ana, beatriz],
    } = await crearAlumnos([
      { nombre: 'Ana García' },
      { nombre: 'Beatriz García' },
      { nombre: 'Carlos López' },
    ]);
    const { items } = await consultar({ nombre: 'GARCIA' });

    expect(items).toEqual([
      expect.objectContaining({ id: ana.id, nombre: ana.nombre }),
      expect.objectContaining({ id: beatriz.id, nombre: beatriz.nombre }),
    ]);
  });

  it.each([
    { caso: 'sin alumnos registrados', poblar: false, query: {} },
    {
      caso: 'sin coincidencias por nombre',
      poblar: true,
      query: { nombre: 'Zoe' },
    },
    {
      caso: 'sin coincidencias por estado',
      poblar: true,
      query: { activo: 'false' },
    },
  ])(
    '[HU-25] [ALUM-NOMINA-05] devuelve cero páginas $caso',
    async ({ poblar, query }) => {
      if (poblar) await crearAlumnos([{ nombre: 'Ana García' }]);

      expect(await consultar(query)).toEqual({
        items: [],
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    },
  );

  async function crearNominaPaginada() {
    const { alumnos } = await crearAlumnos(
      Array.from({ length: 25 }, (_, i) => ({
        nombre: `Alumno ${String(25 - i).padStart(2, '0')}`,
      })),
    );
    return alumnos.map(({ id }) => id).reverse();
  }

  it('[HU-25] [ALUM-NOMINA-06] pagina 25 alumnos en bloques de 10, 10 y 5 sin repetir ni omitir filas', async () => {
    const ids = await crearNominaPaginada();

    for (const [indice, cantidad] of [10, 10, 5].entries()) {
      const page = indice + 1;
      const pagina = await consultar(page === 1 ? {} : { page });
      expect(pagina).toMatchObject({ page, limit: 10, totalPages: 3 });
      expect(pagina.items).toHaveLength(cantidad);
      expect(pagina.items.map(({ id }: { id: number }) => id)).toEqual(
        ids.slice(indice * 10, indice * 10 + cantidad),
      );
    }
  });

  it('[HU-25] [ALUM-NOMINA-07] ajusta la cantidad, el desplazamiento y el total de páginas al cambiar el límite', async () => {
    const ids = await crearNominaPaginada();
    const inicial = await consultar();
    expect(inicial).toMatchObject({ page: 1, limit: 10, totalPages: 3 });
    expect(inicial.items).toHaveLength(10);

    const pagina = await consultar({ limit: 6, page: 2 });
    expect(pagina).toMatchObject({ page: 2, limit: 6, totalPages: 5 });
    expect(pagina.items.map(({ id }: { id: number }) => id)).toEqual(
      ids.slice(6, 12),
    );
  });

  it('[HU-25] [ALUM-NOMINA-08] permite dar de baja al alumno identificado en la nómina sin modificar al otro', async () => {
    const {
      alumnos: [otro, seleccionado],
    } = await crearAlumnos([
      { nombre: 'Ana García' },
      { nombre: 'Beatriz López' },
    ]);
    const {
      items: [, fila],
    } = await consultar();
    expect(fila).toMatchObject({ id: seleccionado.id, activo: true });

    await cliente()
      .delete(`/api/alumnos/${fila.id}`)
      .set('Cookie', cookie)
      .expect(204);

    expect((await consultar()).items).toEqual([
      expect.objectContaining({ id: otro.id, activo: true }),
      expect.objectContaining({ id: seleccionado.id, activo: false }),
    ]);
  });
});
