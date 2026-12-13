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

describe('Reactivación de alumnos', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  const ruta = (id: number | string) => `/api/alumnos/${id}/reactivar`;
  const cliente = () => request(app.getHttpServer());

  function baseDeDatos() {
    return entorno.orm;
  }

  beforeAll(async () => {
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9000');
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'pruebas');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'pruebas');
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'pruebas-reactivar');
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

  it('reactiva el perfil y la cuenta conservando asignación, historial y credenciales', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const password = 'clave-alum-reactivar';
    escenario.alumno.usuario.passwordHash =
      await new Argon2PasswordHasher().hash(password);
    await em.flush();
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(`/api/alumnos/${escenario.alumno.id}`)
      .set('Cookie', acceso)
      .expect(204);

    const reactivacion = await cliente()
      .post(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(200);
    expect(reactivacion.body).toEqual({
      id: escenario.alumno.id,
      mensaje: 'El alumno fue reactivado correctamente.',
    });

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Alumno, escenario.alumno.id);
    expect(perfil).toMatchObject({
      activo: true,
      createdAt: ALTA,
      deletedAt: null,
      deletedById: null,
      profesorAsignadoId: escenario.profesor.id,
      updatedById: escenario.admin.id,
    });
    expect(perfil.updatedAt).toBeInstanceOf(Date);

    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.alumno.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({
      deletedAt: null,
      deletedById: null,
      email: escenario.alumno.usuario.email,
      updatedById: escenario.admin.id,
    });
    expect(cuenta.rolId).toBe(escenario.alumno.usuario.rol.id);
    expect(cuenta.updatedAt).toEqual(perfil.updatedAt);

    const profesor = await lector.findOneOrFail(
      Profesor,
      escenario.profesor.id,
    );
    expect(profesor).toMatchObject({ activo: true, deletedAt: null });
    expect(profesor.updatedAt).toBeNull();

    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);

    await cliente()
      .post('/api/auth/login')
      .send({
        email: escenario.alumno.usuario.email,
        password,
      })
      .expect(200);
  });

  it('deja sin profesor al reactivar un alumno cuyo profesor está dado de baja', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);

    escenario.alumnoSinProfesor.profesorAsignado = escenario.profesorInactivo;
    escenario.alumnoSinProfesor.darDeBaja();
    Object.assign(escenario.alumnoSinProfesor, {
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      updatedAt: ALTA,
      updatedById: escenario.admin.id,
    });
    await em.flush();

    await cliente()
      .post(ruta(escenario.alumnoSinProfesor.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(200);

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(
      Alumno,
      escenario.alumnoSinProfesor.id,
      { populate: ['profesorAsignado'] },
    );
    expect(perfil).toMatchObject({
      activo: true,
      deletedAt: null,
      profesorAsignadoId: null,
      updatedById: escenario.admin.id,
    });

    const profesor = await lector.findOneOrFail(
      Profesor,
      escenario.profesorInactivo.id,
    );
    expect(profesor).toMatchObject({ activo: false, deletedAt: ALTA });
    expect(profesor.updatedById).toBe(escenario.admin.id);

    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.alumnoSinProfesor.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({ deletedAt: null, updatedAt: null });
  });

  it('reactiva un alumno sin asignación sin crear una nueva', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(`/api/alumnos/${escenario.alumnoSinProfesor.id}`)
      .set('Cookie', acceso)
      .expect(204);

    await cliente()
      .post(ruta(escenario.alumnoSinProfesor.id))
      .set('Cookie', acceso)
      .expect(200);

    const perfil = await baseDeDatos()
      .em.fork()
      .findOneOrFail(Alumno, escenario.alumnoSinProfesor.id, {
        populate: ['profesorAsignado'],
      });
    expect(perfil).toMatchObject({ activo: true, profesorAsignadoId: null });
  });

  it('rechaza un alumno inexistente o ya activo sin modificar registros', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    const inexistente = await cliente()
      .post(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(inexistente.body.code).toBe('ALUMNO_NO_ENCONTRADO');

    const activo = await cliente()
      .post(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(409);
    expect(activo.body.code).toBe('ALUMNO_ACTIVO');

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Alumno, escenario.alumno.id);
    expect(perfil).toMatchObject({
      activo: true,
      deletedAt: null,
      updatedAt: null,
      updatedById: null,
    });
    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.alumno.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({ deletedAt: null, updatedAt: null });
  });

  it('rechaza la reactivación sin sesión o sin permiso sin modificar al alumno', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);

    await cliente().post(ruta(escenario.alumnoInactivo.id)).expect(401);

    const sinPermiso = await cliente()
      .post(ruta(escenario.alumnoInactivo.id))
      .set('Cookie', await cookieDe(escenario.alumnoSinPermiso.usuario))
      .expect(403);
    expect(sinPermiso.body.code).toBe('SIN_PERMISO');

    const perfil = await baseDeDatos()
      .em.fork()
      .findOneOrFail(Alumno, escenario.alumnoInactivo.id);
    expect(perfil).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      updatedById: escenario.admin.id,
    });
  });

  it('confirma solo una de dos reactivaciones simultáneas y conserva su auditoría', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const accesos = await Promise.all([
      cookieDe(escenario.admin),
      cookieDe(escenario.otroAdmin),
    ]);

    const respuestas = await Promise.all(
      accesos.map((acceso) =>
        cliente().post(ruta(escenario.alumnoInactivo.id)).set('Cookie', acceso),
      ),
    );

    const estados = respuestas
      .map((respuesta) => respuesta.status)
      .sort((a, b) => a - b);
    expect(estados).toEqual([200, 409]);
    const perdedora = respuestas.find((respuesta) => respuesta.status === 409);
    expect(perdedora?.body.code).toBe('ALUMNO_ACTIVO');

    const perfil = await baseDeDatos()
      .em.fork()
      .findOneOrFail(Alumno, escenario.alumnoInactivo.id);
    expect(perfil.activo).toBe(true);
    expect(perfil.deletedAt).toBeNull();
    expect([escenario.admin.id, escenario.otroAdmin.id]).toContain(
      perfil.updatedById,
    );
  });
});
