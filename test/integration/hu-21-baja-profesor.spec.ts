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

/**
 * Casos de prueba PROF-BAJA-01..10 de la HU 21.
 *
 * Los casos con tipo «Sistema» (PROF-BAJA-01 y 02) son manuales: el diálogo de
 * confirmación y su cancelación pertenecen al cliente. PROF-BAJA-10 verifica la
 * continuidad observable del alumno.
 */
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

  it('[PROF-BAJA-03] [HU-21] [RN-27] da de baja, desasigna a sus alumnos y no altera al otro profesor', async () => {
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

  it('[PROF-BAJA-04] [HU-21] da de baja a un profesor sin alumnos', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(ruta(escenario.profesorSinAlumnos.id))
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Profesor, escenario.profesorSinAlumnos.id),
    ).toMatchObject({
      activo: false,
      deletedById: escenario.admin.id,
      deletedAt: expect.any(Date),
    });
    expect(
      await lector.count(Alumno, {
        profesorAsignado: escenario.profesorSinAlumnos.id,
      }),
    ).toBe(0);
  });

  it('[PROF-BAJA-07] [HU-21] [RN-27] revierte la baja y las desasignaciones si falla la escritura de la cuenta', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);
    const conexion = em.getConnection();
    await conexion.execute(
      'alter table usuario add constraint prueba_rechaza_baja_profesor_hu21 check (deleted_at is null)',
    );
    try {
      await cliente()
        .delete(ruta(escenario.profesor.id))
        .set('Cookie', acceso)
        .expect(500);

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
      }
    } finally {
      await conexion.execute(
        'alter table usuario drop constraint prueba_rechaza_baja_profesor_hu21',
      );
    }
  });

  it('[PROF-BAJA-08] [HU-21] rechaza un profesor inexistente o ya inactivo sin alterar asignaciones ajenas', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    const inexistente = await cliente()
      .delete(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(inexistente.body.code).toBe('PROFESOR_NO_ENCONTRADO');

    const repetida = await cliente()
      .delete(ruta(escenario.profesorInactivo.id))
      .set('Cookie', acceso)
      .expect(409);
    expect(repetida.body.code).toBe('PROFESOR_YA_DADO_DE_BAJA');

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Profesor, escenario.profesorInactivo.id),
    ).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
    });

    const ajeno = await lector.findOneOrFail(Alumno, escenario.alumnoAjeno.id, {
      populate: ['profesorAsignado'],
    });
    expect(ajeno.profesorAsignadoId).toBe(escenario.otroProfesor.id);
  });

  it('[PROF-BAJA-09] [HU-21] [RN-34] niega la baja sin autorización y revoca la sesión previa del profesor dado de baja', async () => {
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
    await login().expect(200);
    const sesionPrevia = await cookieDe(escenario.profesor.usuario);

    await cliente().delete(ruta(escenario.profesor.id)).expect(401);

    const sinPermiso = await cliente()
      .delete(ruta(escenario.profesor.id))
      .set('Cookie', await cookieDe(escenario.alumnoSinPermiso.usuario))
      .expect(403);
    expect(sinPermiso.body.code).toBe('SIN_PERMISO');

    await cliente()
      .delete(ruta(escenario.profesor.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(204);

    await cliente().get('/api/auth/me').set('Cookie', sesionPrevia).expect(401);
    await login().expect(401);
  });

  it('[PROF-BAJA-10] [HU-21] [RN-29] [RN-35] conserva el plan y el historial del alumno, que sigue consultándolos', async () => {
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
  it('[HU-21] [RN-34] conserva el 409 si la cuenta se da de baja entre ambas lecturas', async () => {
    const em = baseDeDatos().em.fork();
    const { profesor, admin, otroAdmin } = await crearEscenarioBaja(em);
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
