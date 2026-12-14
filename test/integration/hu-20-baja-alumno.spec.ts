import { deferred } from '../support/deferred.js';
import { ALUMNO_REPOSITORY } from '../../src/modules/alumnos/alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../src/modules/alumnos/domain/interfaces/alumno.repository.interface.js';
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
import { fechaHoyArgentina } from '../../src/common/application/tiempo/fecha-hoy-argentina.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { FindUsuarioByIdUseCase } from '../../src/modules/auth/application/use-cases/find-usuario-by-id.use-case.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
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
 * Casos de prueba ALUM-BAJA-01..10 de la HU 20.
 *
 * Los casos con tipo «Sistema» (ALUM-BAJA-01 y 02) son manuales y no se
 * automatizan aquí: la confirmación y la cancelación del diálogo pertenecen al
 * cliente. La exclusión del seguimiento de planes (ALUM-BAJA-06) se verifica en
 * la consulta de alumnos asignados; el seguimiento de planes todavía no tiene
 * endpoint en el backend.
 */
describe('HU 20 — Dar de baja alumno', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  const ruta = (id: number | string) => `/api/alumnos/${id}`;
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

  it('[ALUM-BAJA-03] [HU-20] [RN-29] da de baja, conserva la asignación y audita con el actor de la sesión', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);
    const accesoProfesor = await cookieDe(escenario.profesor.usuario);

    await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Alumno, escenario.alumno.id, {
      populate: ['profesorAsignado'],
    });
    expect(perfil).toMatchObject({
      activo: false,
      createdAt: ALTA,
      createdById: null,
      deletedById: escenario.admin.id,
      updatedById: escenario.admin.id,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    expect(perfil.updatedAt).toEqual(perfil.deletedAt);

    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.alumno.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({
      deletedById: escenario.admin.id,
      updatedById: escenario.admin.id,
    });
    expect(cuenta.deletedAt).toEqual(perfil.deletedAt);

    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);

    const conInactivos = await cliente()
      .get('/api/alumnos/asignados?incluirInactivos=true')
      .set('Cookie', accesoProfesor)
      .expect(200);
    expect(conInactivos.body.items).toContainEqual(
      expect.objectContaining({ id: escenario.alumno.id, activo: false }),
    );

    const soloActivos = await cliente()
      .get('/api/alumnos/asignados')
      .set('Cookie', accesoProfesor)
      .expect(200);
    expect(
      soloActivos.body.items.map((item: { id: number }) => item.id),
    ).not.toContain(escenario.alumno.id);
  });

  it('[ALUM-BAJA-04] [HU-20] [RN-29] conserva planes, entrenamientos, ejercicios y series, y el profesor sigue consultando el historial', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    const antes = {
      planes: (await em.find(Plan, { alumno: escenario.alumno.id })).map(
        (plan) => plan.id,
      ),
      entrenamientos: (
        await em.find(Entrenamiento, { alumno: escenario.alumno.id })
      ).map((entrenamiento) => entrenamiento.id),
      series: await em.count(Serie, {
        ejercicioRealizado: escenario.ejercicioRealizado.id,
      }),
    };

    await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    expect(
      (await lector.find(Plan, { alumno: escenario.alumno.id })).map(
        (plan) => plan.id,
      ),
    ).toEqual(antes.planes);
    expect(
      (await lector.find(Entrenamiento, { alumno: escenario.alumno.id })).map(
        (entrenamiento) => entrenamiento.id,
      ),
    ).toEqual(antes.entrenamientos);
    expect(
      await lector.count(Serie, {
        ejercicioRealizado: escenario.ejercicioRealizado.id,
      }),
    ).toBe(antes.series);

    const historial = await cliente()
      .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
      .set('Cookie', await cookieDe(escenario.profesor.usuario))
      .expect(200);
    expect(historial.body.items).toHaveLength(1);
  });

  it('[ALUM-BAJA-06] [HU-20] retira al alumno del listado habitual y lo conserva cuando se piden inactivos', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);
    const accesoProfesor = await cookieDe(escenario.profesor.usuario);

    await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(204);

    const conInactivos = await cliente()
      .get('/api/alumnos/asignados?incluirInactivos=true')
      .set('Cookie', accesoProfesor)
      .expect(200);
    const idsConInactivos = conInactivos.body.items.map(
      (item: { id: number }) => item.id,
    );
    expect(idsConInactivos).toEqual(
      expect.arrayContaining([
        escenario.alumno.id,
        escenario.alumnoInactivo.id,
      ]),
    );
    expect(conInactivos.body.items).toContainEqual(
      expect.objectContaining({ id: escenario.alumno.id, activo: false }),
    );

    const sinInactivos = await cliente()
      .get('/api/alumnos/asignados')
      .set('Cookie', accesoProfesor)
      .expect(200);
    expect(
      sinInactivos.body.items.map((item: { id: number }) => item.id),
    ).not.toContain(escenario.alumno.id);
  });

  it('[ALUM-BAJA-07] [HU-20] rechaza registrar un plan para el alumno dado de baja sin alterar el historial', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(204);
    const planesAntes = await baseDeDatos()
      .em.fork()
      .count(Plan, { alumno: escenario.alumno.id });

    const respuesta = await cliente()
      .post('/api/planes')
      .set('Cookie', await cookieDe(escenario.profesor.usuario))
      .send({
        fechaDesde: fechaHoyArgentina(),
        cantidadSemanas: 4,
        alumnoId: escenario.alumno.id,
        objetivoId: escenario.objetivo.id,
        movilidad: [escenario.ejercicios.movilidad.id],
        core: [escenario.ejercicios.core.id],
        dias: [{ fuerza: [escenario.ejercicios.fuerza.id] }],
        prescripcionesSemanales: [1, 2, 3, 4].map(() => ({
          series: 3,
          cantidadObjetivo: 10,
          rir: 2,
          segundosDeDescanso: 90,
        })),
      })
      .expect(409);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ACTIVO');
    expect(
      await baseDeDatos()
        .em.fork()
        .count(Plan, { alumno: escenario.alumno.id }),
    ).toBe(planesAntes);
  });

  it('[ALUM-BAJA-08] [HU-20] [RN-34] niega la baja sin sesión o sin permiso y rechaza la sesión previa del alumno dado de baja', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const password = 'clave-alum-baja';
    escenario.alumno.usuario.passwordHash =
      await new Argon2PasswordHasher().hash(password);
    await em.flush();
    const login = () =>
      cliente()
        .post('/api/auth/login')
        .send({ email: escenario.alumno.usuario.email, password });
    await login().expect(200);
    const sesionPrevia = await cookieDe(escenario.alumno.usuario);

    await cliente().delete(ruta(escenario.alumno.id)).expect(401);

    const sinPermiso = await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', await cookieDe(escenario.alumnoSinPermiso.usuario))
      .expect(403);
    expect(sinPermiso.body.code).toBe('SIN_PERMISO');

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumno.id),
    ).toMatchObject({
      activo: true,
      deletedAt: null,
    });

    await cliente()
      .delete(ruta(escenario.alumno.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(204);

    await cliente().get('/api/auth/me').set('Cookie', sesionPrevia).expect(401);
    await login().expect(401);
  });

  it('[ALUM-BAJA-09] [HU-20] rechaza un alumno inexistente o ya dado de baja sin alterar historial ni asignación', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    const inexistente = await cliente()
      .delete(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(inexistente.body.code).toBe('ALUMNO_NO_ENCONTRADO');

    const repetida = await cliente()
      .delete(ruta(escenario.alumnoInactivo.id))
      .set('Cookie', acceso)
      .expect(409);
    expect(repetida.body.code).toBe('ALUMNO_YA_DADO_DE_BAJA');

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(
      Alumno,
      escenario.alumnoInactivo.id,
      { populate: ['profesorAsignado'] },
    );
    expect(perfil).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect(
      await lector.count(Plan, { alumno: escenario.alumnoInactivo.id }),
    ).toBe(0);
  });

  it('[ALUM-BAJA-10] [HU-20] da de baja a un alumno sin profesor ni historial y conserva el registro', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(ruta(escenario.alumnoSinProfesor.id))
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(
      Alumno,
      escenario.alumnoSinProfesor.id,
      { populate: ['profesorAsignado'] },
    );
    expect(perfil).toMatchObject({
      activo: false,
      profesorAsignadoId: null,
      deletedById: escenario.admin.id,
    });
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    expect(
      await lector.count(Plan, { alumno: escenario.alumnoSinProfesor.id }),
    ).toBe(0);
    expect(
      await lector.count(Entrenamiento, {
        alumno: escenario.alumnoSinProfesor.id,
      }),
    ).toBe(0);
  });
  it('[HU-20] [RN-34] conserva el 409 si la cuenta se da de baja entre ambas lecturas', async () => {
    const em = baseDeDatos().em.fork();
    const { alumno, admin, otroAdmin } = await crearEscenarioBaja(em);
    const primeraLectura = deferred();
    const continuar = deferred();
    const buscar = app.get(FindUsuarioByIdUseCase);
    const execute = buscar.execute.bind(buscar);
    let pausada = false;
    vi.spyOn(buscar, 'execute').mockImplementation(async (id, ...opciones) => {
      if (id === alumno.usuarioId && !pausada) {
        pausada = true;
        primeraLectura.resolve();
        await continuar.promise;
      }
      return execute(id, ...opciones);
    });
    const perdedora = cliente()
      .delete(ruta(alumno.id))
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
        .delete(ruta(alumno.id))
        .set('Cookie', await cookieDe(admin))
        .expect(204);
    } finally {
      continuar.resolve();
      await perdedora;
    }

    const respuesta = await perdedora;
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.code).toBe('ALUMNO_YA_DADO_DE_BAJA');
    const lector = em.fork();
    const perfil = await lector.findOneOrFail(Alumno, alumno.id);
    const cuenta = await lector.findOneOrFail(Usuario, alumno.usuarioId, {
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

  it('[HU-20] conserva una edición concurrente ajena a los campos de baja', async () => {
    const em = baseDeDatos().em.fork();
    const { alumno, admin } = await crearEscenarioBaja(em);
    const repositorio = app.get<IAlumnoRepository>(ALUMNO_REPOSITORY);
    const guardar = repositorio.deactivateWithUsuario.bind(repositorio);
    const usuarioId = alumno.usuarioId;
    vi.spyOn(repositorio, 'deactivateWithUsuario').mockImplementationOnce(
      async (...datos) => {
        const editor = em.fork();
        const perfil = await editor.findOneOrFail(Alumno, alumno.id);
        const cuenta = await editor.findOneOrFail(Usuario, usuarioId);
        perfil.observaciones = 'Observación concurrente';
        cuenta.passwordHash = 'hash-de-prueba-actualizado';
        await editor.flush();
        return guardar(...datos);
      },
    );

    await cliente()
      .delete(ruta(alumno.id))
      .set('Cookie', await cookieDe(admin))
      .expect(204);

    const lector = em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      activo: false,
      deletedById: admin.id,
      observaciones: 'Observación concurrente',
    });
    expect(
      await lector.findOneOrFail(Usuario, usuarioId, { filters: false }),
    ).toMatchObject({
      deletedById: admin.id,
      passwordHash: 'hash-de-prueba-actualizado',
    });
  });
});
