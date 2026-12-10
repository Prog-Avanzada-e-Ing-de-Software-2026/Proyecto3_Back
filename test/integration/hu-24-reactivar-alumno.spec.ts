import type { EntityManager } from '@mikro-orm/postgresql';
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
import { FindUsuarioByIdIncluyendoBajaUseCase } from '../../src/modules/auth/application/use-cases/find-usuario-by-id-incluyendo-baja.use-case.js';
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
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

type Escenario = Awaited<ReturnType<typeof crearEscenarioBaja>>;

const SITUACIONES = [
  'profesor activo',
  'profesor inactivo aún asignado',
  'sin profesor',
] as const;

type Situacion = (typeof SITUACIONES)[number];

describe('Reactivar alumno — casos de prueba de integración', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  const ruta = (id: number | string) => `/api/alumnos/${id}/reactivar`;
  const cliente = () => request(app.getHttpServer());

  function baseDeDatos() {
    return entorno.orm;
  }

  async function darDeBajaCuenta(
    em: EntityManager,
    usuario: Usuario,
    actorId: number,
  ) {
    Object.assign(usuario, {
      deletedAt: ALTA,
      deletedById: actorId,
      updatedAt: ALTA,
      updatedById: actorId,
    });
    await em.flush();
  }

  async function prepararAlumnoEnBaja(
    em: EntityManager,
    escenario: Escenario,
    situacion: Situacion,
    password: string,
  ) {
    let alumno = escenario.alumnoInactivo;
    let profesorId: number | null = escenario.profesor.id;

    if (situacion !== 'profesor activo') {
      alumno = escenario.alumnoSinProfesor;
      alumno.darDeBaja();
      Object.assign(alumno, {
        deletedAt: ALTA,
        deletedById: escenario.admin.id,
        updatedAt: ALTA,
        updatedById: escenario.admin.id,
      });
      if (situacion === 'profesor inactivo aún asignado') {
        alumno.profesorAsignado = escenario.profesorInactivo;
      }
      profesorId = null;
    }

    await darDeBajaCuenta(em, alumno.usuario, escenario.admin.id);
    alumno.usuario.passwordHash = await new Argon2PasswordHasher().hash(
      password,
    );
    await em.flush();

    return { alumno, profesorId };
  }

  function cookieDeRespuesta(respuesta: request.Response): string {
    const cabecera: unknown = respuesta.headers['set-cookie'];
    const galletas: string[] = Array.isArray(cabecera)
      ? cabecera
      : [String(cabecera)];
    return galletas.map((galleta) => galleta.split(';')[0] ?? '').join('; ');
  }

  beforeAll(async () => {
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9000');
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'pruebas');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'pruebas');
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'pruebas-reactivar-casos');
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

  it('[ALUM-REACT-02] [HU-24] responde 409 al reactivar un alumno activo sin tocar su perfil, cuenta ni auditoría', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);

    const respuesta = await cliente()
      .post(ruta(escenario.alumno.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(409);
    expect(respuesta.body.code).toBe('ALUMNO_ACTIVO');

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumno.id),
    ).toMatchObject({
      activo: true,
      deletedAt: null,
      updatedAt: null,
      updatedById: null,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect(
      await lector.findOneOrFail(Usuario, escenario.alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: null, updatedAt: null, updatedById: null });
  });

  it.each(SITUACIONES)(
    '[ALUM-REACT-03] [HU-24] [RN-31] [RN-32] persiste la reactivación conjunta con %s',
    async (situacion) => {
      const em = baseDeDatos().em.fork();
      const escenario = await crearEscenarioBaja(em);
      const password = `clave-react-${situacion}`;
      const { alumno, profesorId } = await prepararAlumnoEnBaja(
        em,
        escenario,
        situacion,
        password,
      );
      const antes = {
        alumnos: await baseDeDatos().em.count(Alumno),
        usuarios: await baseDeDatos().em.count(Usuario, {}, { filters: false }),
        email: alumno.usuario.email,
        passwordHash: alumno.usuario.passwordHash,
        usuarioId: alumno.usuarioId,
      };

      const respuesta = await cliente()
        .post(ruta(alumno.id))
        .set('Cookie', await cookieDe(escenario.admin))
        .expect(200);
      expect(respuesta.body).toEqual({
        id: alumno.id,
        mensaje: 'El alumno fue reactivado correctamente.',
      });

      const lector = baseDeDatos().em.fork();
      expect(
        await lector.findOneOrFail(Alumno, alumno.id, {
          populate: ['profesorAsignado'],
        }),
      ).toMatchObject({
        activo: true,
        deletedAt: null,
        deletedById: null,
        profesorAsignadoId: profesorId,
      });
      const cuenta = await lector.findOneOrFail(Usuario, antes.usuarioId, {
        filters: false,
      });
      expect(cuenta).toMatchObject({
        deletedAt: null,
        deletedById: null,
        email: antes.email,
        passwordHash: antes.passwordHash,
      });
      expect(await baseDeDatos().em.count(Alumno)).toBe(antes.alumnos);
      expect(
        await baseDeDatos().em.count(Usuario, {}, { filters: false }),
      ).toBe(antes.usuarios);

      await cliente()
        .post('/api/auth/login')
        .send({ email: antes.email, password })
        .expect(200);
    },
  );

  it('[ALUM-REACT-04] [HU-24] [RN-30] registra la auditoría de la reactivación y conserva los datos de creación', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const { alumno } = await prepararAlumnoEnBaja(
      em,
      escenario,
      'profesor activo',
      'clave-react-04',
    );

    const antesEm = baseDeDatos().em.fork();
    const antes = await antesEm.findOneOrFail(Alumno, alumno.id);
    const antesCuenta = await antesEm.findOneOrFail(Usuario, alumno.usuarioId, {
      filters: false,
    });
    const datos = {
      createdAt: antes.createdAt,
      createdById: antes.createdById,
      fechaIngreso: antes.fechaIngreso,
      nombre: antes.nombre,
      fechaNacimiento: antes.fechaNacimiento,
      numeroDocumento: antes.numeroDocumento,
      numeroTelefono: antes.numeroTelefono,
    };

    await cliente()
      .post(ruta(alumno.id))
      .set('Cookie', await cookieDe(escenario.admin))
      .expect(200);

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Alumno, alumno.id);
    expect(perfil).toMatchObject({
      ...datos,
      activo: true,
      deletedAt: null,
      deletedById: null,
      updatedById: escenario.admin.id,
    });
    expect(perfil.updatedAt).toBeInstanceOf(Date);

    const cuenta = await lector.findOneOrFail(
      Usuario,
      escenario.alumnoInactivo.usuarioId,
      { filters: false },
    );
    expect(cuenta).toMatchObject({
      createdAt: antesCuenta.createdAt,
      createdById: antesCuenta.createdById,
      email: antesCuenta.email,
      passwordHash: antesCuenta.passwordHash,
      deletedAt: null,
      deletedById: null,
      updatedById: escenario.admin.id,
    });
    expect(cuenta.rolId).toBe(antesCuenta.rol.id);
    expect(cuenta.updatedAt).toEqual(perfil.updatedAt);
  });

  it('[ALUM-REACT-05] [HU-24] revierte la reactivación completa si falla una escritura', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const { alumno } = await prepararAlumnoEnBaja(
      em,
      escenario,
      'profesor activo',
      'clave-react-05',
    );
    const conexion = baseDeDatos().em.getConnection();

    await conexion.execute(
      "create or replace function fallo_reactivacion_usuario() returns trigger as $$ begin raise exception 'fallo simulado de reactivación'; end; $$ language plpgsql;",
    );
    await conexion.execute(
      'create trigger fallo_reactivacion_usuario before update on usuario for each row when (old.deleted_at is not null and new.deleted_at is null) execute function fallo_reactivacion_usuario();',
    );

    try {
      const respuesta = await cliente()
        .post(ruta(alumno.id))
        .set('Cookie', await cookieDe(escenario.admin))
        .expect(500);
      expect(respuesta.body.code).toBe('ERROR_INTERNO');
    } finally {
      await conexion.execute(
        'drop trigger if exists fallo_reactivacion_usuario on usuario;',
      );
      await conexion.execute(
        'drop function if exists fallo_reactivacion_usuario();',
      );
    }

    const lector = baseDeDatos().em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      updatedAt: ALTA,
      updatedById: escenario.admin.id,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      updatedAt: ALTA,
      updatedById: escenario.admin.id,
    });
  });

  it('[ALUM-REACT-06] [HU-24] confirma una sola de dos reactivaciones simultáneas y conserva la auditoría ganadora', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const { alumno } = await prepararAlumnoEnBaja(
      em,
      escenario,
      'profesor activo',
      'clave-react-06',
    );
    const accesos = await Promise.all([
      cookieDe(escenario.admin),
      cookieDe(escenario.otroAdmin),
    ]);

    const respuestas = await Promise.all(
      accesos.map((acceso) =>
        cliente().post(ruta(alumno.id)).set('Cookie', acceso),
      ),
    );

    const estados = respuestas
      .map((respuesta) => respuesta.status)
      .sort((a, b) => a - b);
    expect(estados).toEqual([200, 409]);
    const perdedora = respuestas.find((respuesta) => respuesta.status === 409);
    expect(perdedora?.body.code).toBe('ALUMNO_ACTIVO');

    const lector = baseDeDatos().em.fork();
    const perfil = await lector.findOneOrFail(Alumno, alumno.id);
    expect(perfil).toMatchObject({
      activo: true,
      deletedAt: null,
      deletedById: null,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect([escenario.admin.id, escenario.otroAdmin.id]).toContain(
      perfil.updatedById,
    );
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: null, deletedById: null });
  });

  it('[ALUM-REACT-07] [HU-24] [RN-27] [RN-31] [RN-30] reactiva sin profesor cuando la baja del profesor se confirma primero', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(`/api/alumnos/${escenario.alumno.id}`)
      .set('Cookie', acceso)
      .expect(204);

    const buscar = app.get(FindUsuarioByIdIncluyendoBajaUseCase);
    const execute = buscar.execute.bind(buscar);
    const llego = deferred();
    const liberar = deferred();
    let pausada = false;
    vi.spyOn(buscar, 'execute').mockImplementation(async (id, ...opciones) => {
      if (id === escenario.alumno.usuarioId && !pausada) {
        pausada = true;
        llego.resolve();
        await liberar.promise;
      }
      return execute(id, ...opciones);
    });

    const reactivacion = cliente()
      .post(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .then((respuesta) => respuesta);

    try {
      await Promise.race([
        llego.promise,
        reactivacion.then((respuesta) => {
          throw new Error(
            `La reactivación no llegó a la lectura de la cuenta: ${respuesta.status}`,
          );
        }),
      ]);
      await cliente()
        .delete(`/api/profesores/${escenario.profesor.id}`)
        .set('Cookie', acceso)
        .expect(204);
    } finally {
      liberar.resolve();
    }

    const respuesta = await reactivacion;
    expect(respuesta.status).toBe(200);

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumno.id, {
        populate: ['profesorAsignado'],
      }),
    ).toMatchObject({
      activo: true,
      deletedAt: null,
      profesorAsignadoId: null,
    });
    expect(
      await lector.findOneOrFail(Profesor, escenario.profesor.id),
    ).toMatchObject({ activo: false });
    expect(
      (await lector.findOneOrFail(Profesor, escenario.profesor.id)).deletedAt,
    ).toBeInstanceOf(Date);
    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);
    expect(
      await lector.findOneOrFail(Usuario, escenario.alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: null, deletedById: null });
  });

  it('[ALUM-REACT-07] [HU-24] [RN-27] [RN-31] conserva el profesor hasta que su baja posterior desasigna al alumno', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const acceso = await cookieDe(escenario.admin);

    await cliente()
      .delete(`/api/alumnos/${escenario.alumno.id}`)
      .set('Cookie', acceso)
      .expect(204);

    await cliente()
      .post(ruta(escenario.alumno.id))
      .set('Cookie', acceso)
      .expect(200);

    const despuesDeReactivar = await baseDeDatos()
      .em.fork()
      .findOneOrFail(Alumno, escenario.alumno.id);
    expect(despuesDeReactivar.profesorAsignadoId).toBe(escenario.profesor.id);

    await cliente()
      .delete(`/api/profesores/${escenario.profesor.id}`)
      .set('Cookie', acceso)
      .expect(204);

    const lector = baseDeDatos().em.fork();
    expect(
      await lector.findOneOrFail(Alumno, escenario.alumno.id),
    ).toMatchObject({
      activo: true,
      profesorAsignadoId: null,
    });
    expect(await lector.count(Plan, { alumno: escenario.alumno.id })).toBe(2);
    expect(
      await lector.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(1);
    expect(
      await lector.findOneOrFail(Usuario, escenario.alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: null });
  });

  it('[ALUM-REACT-08] [HU-24] rechaza un alumno no encontrado o un identificador inválido sin modificar registros', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const { alumno } = await prepararAlumnoEnBaja(
      em,
      escenario,
      'profesor activo',
      'clave-react-08',
    );
    const acceso = await cookieDe(escenario.admin);

    const inexistente = await cliente()
      .post(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(inexistente.body.code).toBe('ALUMNO_NO_ENCONTRADO');

    for (const invalido of ['abc', '0', '2147483648']) {
      await cliente().post(ruta(invalido)).set('Cookie', acceso).expect(400);
    }

    const lector = baseDeDatos().em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      profesorAsignadoId: escenario.profesor.id,
    });
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: ALTA, deletedById: escenario.admin.id });
  });

  it('[ALUM-REACT-09] [HU-24] impide la reactivación sin sesión o sin permiso y mantiene la baja', async () => {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    const { alumno } = await prepararAlumnoEnBaja(
      em,
      escenario,
      'profesor activo',
      'clave-react-09',
    );

    await cliente().post(ruta(alumno.id)).expect(401);

    const sinPermiso = await cliente()
      .post(ruta(alumno.id))
      .set('Cookie', await cookieDe(escenario.alumnoSinPermiso.usuario))
      .expect(403);
    expect(sinPermiso.body.code).toBe('SIN_PERMISO');

    const lector = baseDeDatos().em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
    });
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({ deletedAt: ALTA, deletedById: escenario.admin.id });
  });

  it.each(['conserva al profesor', 'queda sin profesor'] as const)(
    '[ALUM-REACT-12] [HU-24] [RN-29] [RN-30] [RN-28] [RN-34] recupera el acceso y consulta el historial cuando %s',
    async (situacion) => {
      const em = baseDeDatos().em.fork();
      const escenario = await crearEscenarioBaja(em);
      const password = 'clave-react-12';
      escenario.alumno.usuario.passwordHash =
        await new Argon2PasswordHasher().hash(password);
      await em.flush();
      const acceso = await cookieDe(escenario.admin);

      await cliente()
        .delete(`/api/alumnos/${escenario.alumno.id}`)
        .set('Cookie', acceso)
        .expect(204);
      await cliente()
        .post('/api/auth/login')
        .send({ email: escenario.alumno.usuario.email, password })
        .expect(401);

      if (situacion === 'queda sin profesor') {
        await cliente()
          .delete(`/api/profesores/${escenario.profesor.id}`)
          .set('Cookie', acceso)
          .expect(204);
      }

      await cliente()
        .post(ruta(escenario.alumno.id))
        .set('Cookie', acceso)
        .expect(200);

      const sesion = await cliente()
        .post('/api/auth/login')
        .send({ email: escenario.alumno.usuario.email, password })
        .expect(200);
      const accesoAlumno = cookieDeRespuesta(sesion);

      const plan = await cliente()
        .get(`/api/planes/vigente/${escenario.alumno.id}`)
        .set('Cookie', accesoAlumno)
        .expect(200);
      expect(plan.body.id).toBe(escenario.planVigente.id);

      const historial = await cliente()
        .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
        .set('Cookie', accesoAlumno)
        .expect(200);
      expect(historial.body.items).toHaveLength(1);

      const perfil = await baseDeDatos()
        .em.fork()
        .findOneOrFail(Alumno, escenario.alumno.id);
      expect(perfil).toMatchObject({
        activo: true,
        profesorAsignadoId:
          situacion === 'conserva al profesor' ? escenario.profesor.id : null,
      });
    },
  );
});
