import { deferred } from '../support/deferred.js';
import { PROFESOR_REPOSITORY } from '../../src/modules/profesores/profesores.repository-tokens.js';
import type { IProfesorRepository } from '../../src/modules/profesores/domain/interfaces/profesor.repository.interface.js';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { FindUsuarioByIdUseCase } from '../../src/modules/auth/application/use-cases/find-usuario-by-id.use-case.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import {
  ALTA,
  cookieDe,
  crearEscenarioBaja,
  iniciarAplicacionDeBaja,
} from '../support/baja-escenarios.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

describe('HU 21 — Dar de baja profesor', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  const ruta = (id: number | string) => `/api/profesores/${id}`;
  const cliente = () => request(app.getHttpServer());

  function baseDeDatos() {
    return entorno.orm;
  }

  beforeAll(async () => {
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9000');
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'pruebas');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'pruebas');
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'pruebas-baja');
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    app = await iniciarAplicacionDeBaja(entorno);
  }, 180_000);

  beforeEach(async () => {
    await vaciarTablas(baseDeDatos());
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app?.close();
    if (entorno) await cerrarPostgres(entorno);
    vi.unstubAllEnvs();
  });

  it('[HU-21] [HU-30] [HU-31] [RN-27] cuenta alumnos activos asignados y reactiva la misma cuenta sin alumnos', async () => {
    const escenario = await crearEscenarioBaja(baseDeDatos().em.fork());
    const acceso = await cookieDe(escenario.admin);
    const path = ruta(escenario.profesor.id);
    const nomina = () =>
      cliente().get('/api/profesores').set('Cookie', acceso).expect(200);

    expect((await nomina()).body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: escenario.profesor.id,
          estado: 'activo',
          cantidadAlumnos: 2,
        }),
        expect.objectContaining({
          id: escenario.otroProfesor.id,
          cantidadAlumnos: 1,
        }),
      ]),
    );
    await cliente().delete(path).set('Cookie', acceso).expect(204);
    expect((await nomina()).body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: escenario.profesor.id,
          estado: 'baja',
          cantidadAlumnos: 0,
        }),
      ]),
    );

    await cliente()
      .post(path + '/reactivar')
      .set('Cookie', acceso)
      .expect(200);
    expect((await nomina()).body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: escenario.profesor.id,
          estado: 'activo',
          cantidadAlumnos: 0,
        }),
      ]),
    );
    const lector = baseDeDatos().em.fork();
    const profesor = await lector.findOneOrFail(
      Profesor,
      escenario.profesor.id,
    );
    expect(profesor.usuarioId).toBe(escenario.profesor.usuarioId);
    const usuario = await lector.findOneOrFail(Usuario, profesor.usuarioId, {
      filters: false,
    });
    expect(usuario.estaActivo()).toBe(true);

    for (const asignado of [
      escenario.alumno,
      escenario.alumnoInactivo,
      escenario.alumnoSinPermiso,
    ]) {
      const alumno = await lector.findOneOrFail(Alumno, asignado.id, {
        populate: ['profesorAsignado'],
      });
      expect(alumno.profesorAsignadoId).toBeNull();
    }
  });

  it('[PROF-BAJA-01] [HU-21] [RN-27] da de baja, desasigna a sus alumnos y no altera al otro profesor', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    const respuesta = await cliente()
      .delete(ruta(escenario.profesor.id))
      .set('Cookie', acceso)
      .expect(204);
    expect(respuesta.text).toBe('');

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Profesor, escenario.profesor.id);
    expect(perfil).toMatchObject({
      activo: false,
      deletedById: escenario.admin.id,
      updatedById: escenario.admin.id,
    });
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    expect(perfil.updatedAt).toEqual(perfil.deletedAt);

    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.profesor.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({
      deletedById: escenario.admin.id,
      updatedById: escenario.admin.id,
      deletedAt: perfil.deletedAt,
      updatedAt: perfil.updatedAt,
    });

    for (const asignado of [
      escenario.alumno,
      escenario.alumnoInactivo,
      escenario.alumnoSinPermiso,
    ]) {
      const alumno = await lector.findOneOrFail(Alumno, asignado.id, {
        populate: ['profesorAsignado'],
      });
      expect(alumno.profesorAsignadoId).toBeNull();
      expect(alumno).toMatchObject({
        activo: asignado.activo,
        deletedAt: asignado.deletedAt,
        deletedById: asignado.deletedById,
        updatedAt: perfil.updatedAt,
        updatedById: escenario.admin.id,
      });
    }
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumno.id),
    ).toMatchObject({ activo: true });
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumnoInactivo.id),
    ).toMatchObject({ activo: false, deletedAt: ALTA });

    const ajeno = await lector.findOneOrFail(Alumno, escenario.alumnoAjeno.id, {
      populate: ['profesorAsignado'],
    });
    expect(ajeno.profesorAsignadoId).toBe(escenario.otroProfesor.id);
    expect(
      await lector.findOneOrFail(Profesor, escenario.otroProfesor.id),
    ).toMatchObject({ activo: true, deletedAt: null });

    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);
  });

  it.each([false, true])(
    '[PROF-BAJA-01] [HU-21] [RN-27] da de baja sin alumnos activos (hay un alumno de baja: %s)',
    async (hayAlumnoDeBaja) => {
      const em = baseDeDatos().em.fork();
      const escenario = await crearEscenarioBaja(em);
      const acceso = await cookieDe(escenario.admin);
      const { profesorSinAlumnos, alumnoInactivo, admin } = escenario;
      if (hayAlumnoDeBaja) {
        alumnoInactivo.profesorAsignado = profesorSinAlumnos;
        await em.flush();
      }

      await cliente()
        .delete(ruta(escenario.profesorSinAlumnos.id))
        .set('Cookie', acceso)
        .expect(204);

      const lector = baseDeDatos().em.fork();
      const perfil = await lector.findOneOrFail(
        Profesor,
        profesorSinAlumnos.id,
      );
      expect(perfil).toMatchObject({
        activo: false,
        deletedById: admin.id,
        deletedAt: expect.any(Date),
      });
      expect(
        await lector.findOneOrFail(Usuario, profesorSinAlumnos.usuarioId, {
          filters: false,
        }),
      ).toMatchObject({
        deletedById: admin.id,
        updatedById: admin.id,
        deletedAt: perfil.deletedAt,
        updatedAt: perfil.deletedAt,
      });
      expect(
        await lector.count(Alumno, {
          profesorAsignado: profesorSinAlumnos.id,
        }),
      ).toBe(0);
      if (hayAlumnoDeBaja) {
        const alumno = await lector.findOneOrFail(Alumno, alumnoInactivo.id);
        expect(alumno.profesorAsignadoId).toBeNull();
        expect(alumno).toMatchObject({
          activo: false,
          deletedAt: alumnoInactivo.deletedAt,
          deletedById: alumnoInactivo.deletedById,
          updatedAt: perfil.deletedAt,
          updatedById: admin.id,
        });
      }
    },
  );

  it('[PROF-BAJA-04] [HU-21] [RN-27] revierte la baja y las desasignaciones si falla la escritura de la cuenta', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);
    const conexion = em.getConnection();
    await conexion.execute(
      'alter table usuario add constraint prueba_rechaza_baja_profesor_hu21 check (deleted_at is null)',
    );
    try {
      const respuesta = await cliente()
        .delete(ruta(escenario.profesor.id))
        .set('Cookie', acceso)
        .expect(500);
      expect(respuesta.body.code).toBe('ERROR_INTERNO');

      const lector = baseDeDatos().em.fork();
      const sinCambios = {
        deletedAt: null,
        deletedById: null,
        updatedAt: null,
        updatedById: null,
      };
      expect(
        await lector.findOneOrFail(Profesor, escenario.profesor.id),
      ).toMatchObject({
        ...sinCambios,
        activo: true,
      });
      expect(
        await lector.findOneOrFail(Usuario, escenario.profesor.usuarioId),
      ).toMatchObject(sinCambios);
      for (const asignado of [
        escenario.alumno,
        escenario.alumnoInactivo,
        escenario.alumnoSinPermiso,
      ]) {
        const alumno = await lector.findOneOrFail(Alumno, asignado.id, {
          populate: ['profesorAsignado'],
        });
        expect(alumno.profesorAsignadoId).toBe(escenario.profesor.id);
        expect(alumno).toMatchObject({
          activo: asignado.activo,
          deletedAt: asignado.deletedAt,
          deletedById: asignado.deletedById,
          updatedAt: asignado.updatedAt,
          updatedById: asignado.updatedById,
        });
      }
    } finally {
      await conexion.execute(
        'alter table usuario drop constraint prueba_rechaza_baja_profesor_hu21',
      );
    }
  });

  it.each([
    [404, 'PROFESOR_NO_ENCONTRADO'],
    [409, 'PROFESOR_YA_DADO_DE_BAJA'],
  ] as const)(
    '[PROF-BAJA-03] [HU-21] rechaza una baja inválida sin alterar el estado (%s)',
    async (estado, codigo) => {
      const em = baseDeDatos().em.fork();
      const escenario = await crearEscenarioBaja(em);
      const acceso = await cookieDe(escenario.admin);
      const { profesorInactivo, admin } = escenario;
      const auditoriaPrevia = {
        deletedAt: ALTA,
        deletedById: admin.id,
        updatedAt: ALTA,
        updatedById: admin.id,
      };
      Object.assign(profesorInactivo.usuario, auditoriaPrevia);
      await em.flush();

      const id = estado === 404 ? 2_147_483_647 : profesorInactivo.id;
      const respuesta = await cliente()
        .delete(ruta(id))
        .set('Cookie', acceso)
        .expect(estado);
      expect(respuesta.body.code).toBe(codigo);

      const lector = baseDeDatos().em.fork();
      expect(
        await lector.findOneOrFail(Profesor, profesorInactivo.id),
      ).toMatchObject({ ...auditoriaPrevia, activo: false });
      expect(
        await lector.findOneOrFail(Usuario, profesorInactivo.usuarioId, {
          filters: false,
        }),
      ).toMatchObject(auditoriaPrevia);

      const ajeno = await lector.findOneOrFail(
        Alumno,
        escenario.alumnoAjeno.id,
        {
          populate: ['profesorAsignado'],
        },
      );
      expect(ajeno.profesorAsignadoId).toBe(escenario.otroProfesor.id);
    },
  );

  it.each([401, 403])(
    '[PROF-BAJA-05] [HU-21] impide la baja sin autorización (%s)',
    async (estado) => {
      const escenario = await crearEscenarioBaja(baseDeDatos().em.fork());
      const solicitud = cliente().delete(ruta(escenario.profesor.id));
      if (estado === 403)
        solicitud.set(
          'Cookie',
          await cookieDe(escenario.alumnoSinPermiso.usuario),
        );

      const respuesta = await solicitud.expect(estado);
      if (estado === 403) expect(respuesta.body.code).toBe('SIN_PERMISO');
      const lector = baseDeDatos().em.fork();
      const perfil = await lector.findOneOrFail(
        Profesor,
        escenario.profesor.id,
      );
      const cuenta = await lector.findOneOrFail(Usuario, perfil.usuarioId, {
        filters: false,
      });
      const sinCambios = {
        deletedAt: null,
        deletedById: null,
        updatedAt: null,
        updatedById: null,
      };
      expect(perfil).toMatchObject({ ...sinCambios, activo: true });
      expect(cuenta).toMatchObject(sinCambios);
      const asignados = await lector.find(
        Alumno,
        { profesorAsignado: perfil.id },
        { orderBy: { id: 'asc' } },
      );
      expect(asignados.map(({ id }) => id)).toEqual(
        [
          escenario.alumno.id,
          escenario.alumnoInactivo.id,
          escenario.alumnoSinPermiso.id,
        ].sort((primero, segundo) => primero - segundo),
      );
    },
  );

  it('[PROF-BAJA-01] [HU-21] [RN-34] rechaza el inicio, la renovación y el acceso con una sesión anterior a la baja', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const password = 'clave-prof-baja';
    escenario.profesor.usuario.passwordHash =
      await new Argon2PasswordHasher().hash(password);
    await em.flush();
    const login = () =>
      cliente()
        .post('/api/auth/login')
        .send({ email: escenario.profesor.usuario.email, password });
    const sesion = await login().expect(200);
    const cabecera = sesion.headers['set-cookie'];
    const cookies: string[] = Array.isArray(cabecera) ? cabecera : [];
    const acceso = cookies
      .find((cookie) => cookie.startsWith('access='))
      ?.split(';')[0];
    const refresh = cookies
      .find((cookie) => cookie.startsWith('refresh='))
      ?.split(';')[0];
    if (!acceso || !refresh)
      throw new Error('El login debe emitir ambas cookies.');
    await cliente().get('/api/auth/me').set('Cookie', acceso).expect(200);
    await cliente()
      .post('/api/auth/refresh')
      .set('Cookie', refresh)
      .expect(200);

    await cliente()
      .delete(ruta(escenario.profesor.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(204);

    await cliente().get('/api/auth/me').set('Cookie', acceso).expect(401);
    await cliente()
      .post('/api/auth/refresh')
      .set('Cookie', refresh)
      .expect(401);
    await login().expect(401);
  });

  it('[PROF-BAJA-01] [HU-21] [RN-29] [RN-35] conserva el plan y el historial del alumno, que sigue consultándolos', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(ruta(escenario.profesor.id))
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    const alumno = await lector.findOneOrFail(Alumno, escenario.alumno.id, {
      populate: ['profesorAsignado'],
    });
    expect(alumno).toMatchObject({ activo: true, profesorAsignadoId: null });
    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);

    const perfil = await lector.findOneOrFail(Profesor, escenario.profesor.id);
    expect(perfil).toMatchObject({
      activo: false,
      deletedById: escenario.admin.id,
    });
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    expect(
      await lector.findOneOrFail(Usuario, escenario.profesor.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedById: escenario.admin.id });

    const accesoAlumno = await cookieDe(escenario.alumno.usuario);
    await cliente()
      .get(`/api/planes/vigente/${escenario.alumno.id}`)
      .set('Cookie', accesoAlumno)
      .expect(200);

    const historial = await cliente()
      .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
      .set('Cookie', accesoAlumno)
      .expect(200);
    expect(historial.body.items).toHaveLength(1);

    await cliente()
      .post('/api/entrenamientos')
      .set('Cookie', accesoAlumno)
      .send({
        ejercicios: [
          {
            ejercicioId: escenario.ejercicios.fuerza.id,
            series: [{ cantidad: 3, peso: 40 }],
          },
        ],
      })
      .expect(201);

    const historialActualizado = await cliente()
      .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
      .set('Cookie', accesoAlumno)
      .expect(200);
    expect(historialActualizado.body.items).toHaveLength(2);
  });
  it('[PROF-BAJA-06] [HU-21] [RN-27] [RN-34] confirma una sola baja concurrente y conserva la auditoría ganadora', async () => {
    const em = baseDeDatos().em.fork();
    const {
      profesor,
      admin,
      otroAdmin,
      alumno,
      alumnoInactivo,
      alumnoSinPermiso,
    } = await crearEscenarioBaja(em);
    const primeraLectura = deferred();
    const continuar = deferred();
    const buscar = app.get(FindUsuarioByIdUseCase);
    const execute = buscar.execute.bind(buscar);
    let pausada = false;
    vi.spyOn(buscar, 'execute').mockImplementation(async (id, ...opciones) => {
      if (id === profesor.usuarioId && !pausada) {
        pausada = true;
        primeraLectura.resolve();
        await continuar.promise;
      }
      return execute(id, ...opciones);
    });
    const perdedora = cliente()
      .delete(ruta(profesor.id))
      .set('Cookie', await cookieDe(otroAdmin))
      .then((respuesta) => respuesta);

    try {
      await Promise.race([
        primeraLectura.promise,
        perdedora.then((respuesta) => {
          throw new Error(
            `La solicitud no llegó a la lectura de la cuenta: ${respuesta.status}`,
          );
        }),
      ]);
      await cliente()
        .delete(ruta(profesor.id))
        .set('Cookie', await cookieDe(admin))
        .expect(204);
    } finally {
      continuar.resolve();
      await perdedora;
    }

    const respuesta = await perdedora;
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.code).toBe('PROFESOR_YA_DADO_DE_BAJA');
    const lector = em.fork();
    const perfil = await lector.findOneOrFail(Profesor, profesor.id);
    const cuenta = await lector.findOneOrFail(Usuario, profesor.usuarioId, {
      filters: false,
    });
    expect(perfil).toMatchObject({
      activo: false,
      deletedById: admin.id,
      updatedById: admin.id,
    });
    expect(cuenta).toMatchObject({
      deletedById: admin.id,
      updatedById: admin.id,
      deletedAt: perfil.deletedAt,
      updatedAt: perfil.updatedAt,
    });
    for (const asignado of [alumno, alumnoInactivo, alumnoSinPermiso]) {
      const guardado = await lector.findOneOrFail(Alumno, asignado.id);
      expect(guardado.profesorAsignadoId).toBeNull();
      expect(guardado).toMatchObject({
        activo: asignado.activo,
        deletedAt: asignado.deletedAt,
        deletedById: asignado.deletedById,
        updatedAt: perfil.updatedAt,
        updatedById: admin.id,
      });
    }
  });

  it('[HU-21] [RN-27] revalida el conjunto si cambia antes de bloquear las asignaciones', async () => {
    const em = baseDeDatos().em.fork();
    const {
      profesor,
      otroProfesor,
      alumno,
      alumnoSinProfesor,
      alumnoInactivo,
      admin,
      otroAdmin,
    } = await crearEscenarioBaja(em);
    const repositorio = app.get<IProfesorRepository>(PROFESOR_REPOSITORY);
    const guardar =
      repositorio.deactivateWithUsuarioAndDeasignacion.bind(repositorio);
    const escritura = vi
      .spyOn(repositorio, 'deactivateWithUsuarioAndDeasignacion')
      .mockImplementationOnce(async (...datos) => {
        const editor = em.fork();
        const saliente = await editor.findOneOrFail(Alumno, alumno.id);
        saliente.profesorAsignado = editor.getReference(
          Profesor,
          otroProfesor.id,
        );
        saliente.updatedAt = ALTA;
        saliente.updatedById = otroAdmin.id;
        const entrante = await editor.findOneOrFail(
          Alumno,
          alumnoSinProfesor.id,
        );
        entrante.profesorAsignado = editor.getReference(Profesor, profesor.id);
        entrante.observaciones = 'Se conserva al desasignar';
        await editor.flush();
        return guardar(...datos);
      });

    await cliente()
      .delete(ruta(profesor.id))
      .set('Cookie', await cookieDe(admin))
      .expect(204);

    expect(escritura).toHaveBeenCalledTimes(2);
    const lector = em.fork();
    expect(await lector.findOneOrFail(Profesor, profesor.id)).toMatchObject({
      activo: false,
      deletedById: admin.id,
    });
    expect(await lector.count(Alumno, { profesorAsignado: profesor.id })).toBe(
      0,
    );
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      profesorAsignadoId: otroProfesor.id,
      updatedAt: ALTA,
      updatedById: otroAdmin.id,
    });
    expect(
      await lector.findOneOrFail(Alumno, alumnoSinProfesor.id),
    ).toMatchObject({
      profesorAsignado: null,
      activo: true,
      deletedAt: null,
      updatedById: admin.id,
      observaciones: 'Se conserva al desasignar',
    });
    expect(await lector.findOneOrFail(Alumno, alumnoInactivo.id)).toMatchObject(
      {
        profesorAsignado: null,
        activo: false,
        deletedAt: ALTA,
        updatedById: admin.id,
      },
    );
  });
  it('[HU-21] [RN-27] aborta sin escrituras de baja si las asignaciones cambian durante los dos intentos', async () => {
    const em = baseDeDatos().em.fork();
    const { profesor, alumno, alumnoSinProfesor, admin, otroAdmin } =
      await crearEscenarioBaja(em);
    const repositorio = app.get<IProfesorRepository>(PROFESOR_REPOSITORY);
    const guardar =
      repositorio.deactivateWithUsuarioAndDeasignacion.bind(repositorio);
    let intento = 0;
    const escritura = vi
      .spyOn(repositorio, 'deactivateWithUsuarioAndDeasignacion')
      .mockImplementation(async (...datos) => {
        const editor = em.fork();
        const entrante = await editor.findOneOrFail(
          Alumno,
          alumnoSinProfesor.id,
        );
        entrante.profesorAsignado =
          ++intento === 1 ? editor.getReference(Profesor, profesor.id) : null;
        entrante.updatedAt = ALTA;
        entrante.updatedById = otroAdmin.id;
        await editor.flush();
        return guardar(...datos);
      });

    const respuesta = await cliente()
      .delete(ruta(profesor.id))
      .set('Cookie', await cookieDe(admin))
      .expect(409);

    expect(respuesta.body.code).toBe('CONFLICTO');
    expect(escritura).toHaveBeenCalledTimes(2);
    const lector = em.fork();
    const sinBaja = {
      deletedAt: null,
      deletedById: null,
      updatedAt: null,
      updatedById: null,
    };
    expect(await lector.findOneOrFail(Profesor, profesor.id)).toMatchObject({
      activo: true,
      ...sinBaja,
    });
    expect(
      await lector.findOneOrFail(Usuario, profesor.usuarioId, {
        filters: false,
      }),
    ).toMatchObject(sinBaja);
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      profesorAsignadoId: profesor.id,
      ...sinBaja,
    });
    expect(
      await lector.findOneOrFail(Alumno, alumnoSinProfesor.id),
    ).toMatchObject({
      profesorAsignado: null,
      updatedAt: ALTA,
      updatedById: otroAdmin.id,
    });
  });
});
