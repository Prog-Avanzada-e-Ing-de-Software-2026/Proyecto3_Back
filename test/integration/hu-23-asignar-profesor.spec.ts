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
import { ALUMNO_REPOSITORY } from '../../src/modules/alumnos/alumnos.repository-tokens.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../src/modules/alumnos/domain/interfaces/alumno.repository.interface.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import {
  ALTA,
  cookieDe,
  crearEscenarioBaja,
  iniciarAplicacionDeBaja,
  sumarDias,
} from '../support/baja-escenarios.js';
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

/**
 * Casos ALUM-ASIG-01..12 de la HU 23.
 *
 * ALUM-ASIG-09 y la cancelación de ALUM-ASIG-10 pertenecen a la interfaz del
 * cliente. Aquí se verifican sus efectos observables en el backend: la nómina
 * expone el profesor actual y el nuevo, y un alumno dado de baja no admite
 * asignación (cubierto además por ALUM-ASIG-02).
 */
describe('HU 23 — Asignar el profesor de un alumno', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication<App>;

  const ruta = (id: number | string) => `/api/alumnos/${id}/profesor`;
  const cliente = () => request(app.getHttpServer());

  function baseDeDatos() {
    return entorno.orm;
  }

  beforeAll(async () => {
    vi.stubEnv('AWS_ENDPOINT_URL_S3', 'http://127.0.0.1:9000');
    vi.stubEnv('AWS_ACCESS_KEY_ID', 'pruebas');
    vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'pruebas');
    vi.stubEnv('AWS_REGION', 'us-east-1');
    vi.stubEnv('S3_BUCKET', 'pruebas-asignacion');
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

  async function preparar() {
    const em = baseDeDatos().em.fork();
    const escenario = await crearEscenarioBaja(em);
    return {
      em,
      ...escenario,
      acceso: await cookieDe(escenario.admin),
    };
  }

  function asignar(
    alumnoId: number | string,
    profesorId: number,
    acceso?: string,
  ) {
    const solicitud = cliente().put(ruta(alumnoId)).send({ profesorId });
    if (acceso !== undefined) solicitud.set('Cookie', acceso);
    return solicitud;
  }

  async function leerAlumno(id: number) {
    return baseDeDatos()
      .em.fork()
      .findOneOrFail(Alumno, id, { filters: false });
  }

  async function filaDeNomina(alumnoId: number, acceso: string) {
    const { body } = await cliente()
      .get('/api/alumnos/nomina')
      .query({ limit: 100 })
      .set('Cookie', acceso)
      .expect(200);
    return body.items.find((fila: { id: number }) => fila.id === alumnoId);
  }

  function datosPerfil(perfil: Alumno | Profesor) {
    const {
      id,
      nombre,
      fechaNacimiento,
      numeroDocumento,
      numeroTelefono,
      fechaIngreso,
      activo,
      createdAt,
      createdById,
      updatedAt,
      updatedById,
      deletedAt,
      deletedById,
    } = perfil;
    return {
      id,
      nombre,
      fechaNacimiento,
      numeroDocumento,
      numeroTelefono,
      fechaIngreso,
      activo,
      createdAt,
      createdById,
      updatedAt,
      updatedById,
      deletedAt,
      deletedById,
    };
  }

  function datosCuenta(usuario: Usuario) {
    const {
      email,
      passwordHash,
      createdAt,
      createdById,
      updatedAt,
      updatedById,
      deletedAt,
      deletedById,
    } = usuario;
    return {
      email,
      passwordHash,
      createdAt,
      createdById,
      updatedAt,
      updatedById,
      deletedAt,
      deletedById,
    };
  }

  function datosPlan(plan: Plan) {
    return {
      id: plan.id,
      numeroPlan: plan.numeroPlan,
      fechaDesde: plan.fechaDesde,
      fechaHasta: plan.fechaHasta,
      fechaRegistro: plan.fechaRegistro,
      comentario: plan.comentario,
      alumnoId: plan.alumno.id,
      profesorId: plan.profesor.id,
      createdAt: plan.createdAt,
      createdById: plan.createdById,
      updatedAt: plan.updatedAt,
      updatedById: plan.updatedById,
      deletedAt: plan.deletedAt,
      deletedById: plan.deletedById,
    };
  }

  it.each([
    [
      'alumno de baja y profesor activo',
      'alumnoInactivo',
      'otroProfesor',
      'ALUMNO_INACTIVO',
    ],
    [
      'alumno activo y profesor de baja',
      'alumno',
      'profesorInactivo',
      'PROFESOR_INACTIVO',
    ],
    ['ambos de baja', 'alumnoInactivo', 'profesorInactivo', 'ALUMNO_INACTIVO'],
  ] as const)(
    '[ALUM-ASIG-02] [HU-23] [RN-26] rechaza la asignación con %s',
    async (_caso, alumnoClave, profesorClave, codigo) => {
      const escenario = await preparar();
      const alumno = escenario[alumnoClave];
      const profesor = escenario[profesorClave];
      const asignacionPrevia = alumno.profesorAsignadoId;

      const respuesta = await asignar(
        alumno.id,
        profesor.id,
        escenario.acceso,
      ).expect(409);

      expect(respuesta.body.code).toBe(codigo);
      expect((await leerAlumno(alumno.id)).profesorAsignadoId).toBe(
        asignacionPrevia,
      );
    },
  );

  it.each([
    ['sin profesor', 'alumnoSinProfesor', 'otroProfesor'],
    ['con otro profesor', 'alumnoAjeno', 'profesor'],
  ] as const)(
    '[ALUM-ASIG-03] [HU-23] [RN-26] asigna el profesor a un alumno %s',
    async (_caso, alumnoClave, profesorClave) => {
      const escenario = await preparar();
      const alumno = escenario[alumnoClave];
      const profesor = escenario[profesorClave];

      const respuesta = await asignar(
        alumno.id,
        profesor.id,
        escenario.acceso,
      ).expect(200);

      expect(respuesta.body).toEqual({
        id: alumno.id,
        mensaje: 'El profesor fue asignado correctamente.',
      });
      expect((await leerAlumno(alumno.id)).profesorAsignadoId).toBe(
        profesor.id,
      );
      expect(await filaDeNomina(alumno.id, escenario.acceso)).toMatchObject({
        id: alumno.id,
        profesorAsignado: { id: profesor.id, nombre: profesor.nombre },
      });
    },
  );

  it('[ALUM-ASIG-03] [HU-23] [RN-27] asigna un profesor a un alumno que quedó sin profesor tras la baja del anterior', async () => {
    const escenario = await preparar();

    await cliente()
      .delete(`/api/profesores/${escenario.profesor.id}`)
      .set('Cookie', escenario.acceso)
      .expect(204);
    expect(
      (await leerAlumno(escenario.alumno.id)).profesorAsignadoId,
    ).toBeNull();

    await asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(200);

    expect(
      await filaDeNomina(escenario.alumno.id, escenario.acceso),
    ).toMatchObject({
      profesorAsignado: {
        id: escenario.otroProfesor.id,
        nombre: escenario.otroProfesor.nombre,
      },
    });
  });

  it('[ALUM-ASIG-03] [HU-23] repite la misma asignación sin cambiar estado ni auditoría', async () => {
    const escenario = await preparar();

    await asignar(
      escenario.alumno.id,
      escenario.profesor.id,
      escenario.acceso,
    ).expect(200);

    const guardado = await leerAlumno(escenario.alumno.id);
    expect(guardado.profesorAsignadoId).toBe(escenario.profesor.id);
    expect(guardado.updatedAt).toBeNull();
    expect(guardado.updatedById).toBeNull();
  });

  it('[ALUM-ASIG-04] [HU-23] rechaza un alumno inexistente', async () => {
    const escenario = await preparar();

    const respuesta = await asignar(
      999_999,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(404);

    expect(respuesta.body.code).toBe('ALUMNO_NO_ENCONTRADO');
  });

  it('[ALUM-ASIG-04] [HU-23] rechaza un profesor inexistente sin modificar la asignación', async () => {
    const escenario = await preparar();

    const respuesta = await asignar(
      escenario.alumno.id,
      999_999,
      escenario.acceso,
    ).expect(404);

    expect(respuesta.body.code).toBe('PROFESOR_NO_ENCONTRADO');
    expect((await leerAlumno(escenario.alumno.id)).profesorAsignadoId).toBe(
      escenario.profesor.id,
    );
  });

  it.each([
    [
      'identificador de alumno no entero',
      'abc',
      (p: number) => ({ profesorId: p }),
    ],
    [
      'identificador de alumno no positivo',
      '0',
      (p: number) => ({ profesorId: p }),
    ],
    ['profesorId ausente', null, () => ({})],
    ['profesorId nulo', null, () => ({ profesorId: null })],
    ['profesorId de texto', null, () => ({ profesorId: '15' })],
    ['profesorId no entero', null, () => ({ profesorId: 1.5 })],
    ['profesorId no positivo', null, () => ({ profesorId: 0 })],
  ] as const)(
    '[ALUM-ASIG-04] [HU-23] rechaza una solicitud con %s',
    async (_caso, alumnoId, cuerpo) => {
      const escenario = await preparar();
      const destino = escenario.otroProfesor.id;

      await cliente()
        .put(ruta(alumnoId ?? escenario.alumno.id))
        .set('Cookie', escenario.acceso)
        .send(cuerpo(destino))
        .expect(400);

      expect((await leerAlumno(escenario.alumno.id)).profesorAsignadoId).toBe(
        escenario.profesor.id,
      );
    },
  );

  it.each([
    ['sin sesión', undefined, 401],
    ['con una sesión inválida', 'access=sesion-invalida', 401],
    ['con un alumno autenticado', 'alumno', 403],
    ['con un profesor autenticado', 'profesor', 403],
  ] as const)(
    '[ALUM-ASIG-05] [HU-23] rechaza la asignación %s',
    async (_caso, solicitante, estado) => {
      const escenario = await preparar();
      const cookie =
        solicitante === 'alumno'
          ? await cookieDe(escenario.alumno.usuario)
          : solicitante === 'profesor'
            ? await cookieDe(escenario.profesor.usuario)
            : solicitante;

      await asignar(
        escenario.alumno.id,
        escenario.otroProfesor.id,
        cookie,
      ).expect(estado);

      expect((await leerAlumno(escenario.alumno.id)).profesorAsignadoId).toBe(
        escenario.profesor.id,
      );
    },
  );

  it('[ALUM-ASIG-06] [HU-23] conserva planes, entrenamientos y autoría histórica al reasignar', async () => {
    const escenario = await preparar();
    const lector = baseDeDatos().em.fork();
    const [planVigente, planHistorico] = await Promise.all([
      lector.findOneOrFail(Plan, escenario.planVigente.id, {
        populate: ['alumno', 'profesor'],
        filters: false,
      }),
      lector.findOneOrFail(Plan, escenario.planHistorico.id, {
        populate: ['alumno', 'profesor'],
        filters: false,
      }),
    ]);
    const entrenamiento = await lector.findOneOrFail(
      Entrenamiento,
      escenario.entrenamiento.id,
      { populate: ['alumno', 'plan'], filters: false },
    );
    const planesAntes = [planVigente, planHistorico].map(datosPlan);
    const entrenamientosAntes = await lector.count(Entrenamiento, {
      alumno: escenario.alumno.id,
    });

    await asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(200);

    const lectorFinal = baseDeDatos().em.fork();
    const planesDespues = await Promise.all(
      [planVigente.id, planHistorico.id].map((id) =>
        lectorFinal.findOneOrFail(Plan, id, {
          populate: ['alumno', 'profesor'],
          filters: false,
        }),
      ),
    );
    expect(planesDespues.map(datosPlan)).toEqual(planesAntes);
    expect(
      planesDespues.every((plan) => plan.profesor.id === escenario.profesor.id),
    ).toBe(true);
    expect(
      await lectorFinal.findOneOrFail(Entrenamiento, entrenamiento.id, {
        populate: ['alumno', 'plan'],
        filters: false,
      }),
    ).toMatchObject({
      id: entrenamiento.id,
      alumno: { id: escenario.alumno.id },
      plan: { id: escenario.planVigente.id },
      fecha: entrenamiento.fecha,
      comentario: entrenamiento.comentario,
    });
    expect(
      await lectorFinal.count(Entrenamiento, { alumno: escenario.alumno.id }),
    ).toBe(entrenamientosAntes);
    expect(await lectorFinal.count(Plan, { alumno: escenario.alumno.id })).toBe(
      2,
    );
  });

  it('[ALUM-ASIG-07] [HU-23] [RN-12] [RN-28] [RN-35] transfiere el seguimiento y el acceso al nuevo profesor', async () => {
    const escenario = await preparar();
    const anterior = await cookieDe(escenario.profesor.usuario);
    const nuevo = await cookieDe(escenario.otroProfesor.usuario);
    const alumno = await cookieDe(escenario.alumno.usuario);

    await asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(200);

    await cliente()
      .get(`/api/planes/vigente/${escenario.alumno.id}`)
      .set('Cookie', nuevo)
      .expect(200);
    const ajeno = await cliente()
      .get(`/api/planes/vigente/${escenario.alumno.id}`)
      .set('Cookie', anterior)
      .expect(403);
    expect(ajeno.body.code).toBe('ALUMNO_NO_ASIGNADO');

    await cliente()
      .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
      .set('Cookie', nuevo)
      .expect(200);
    const historialAjeno = await cliente()
      .get(`/api/entrenamientos/historial/${escenario.alumno.id}`)
      .set('Cookie', anterior)
      .expect(403);
    expect(historialAjeno.body.code).toBe('ENTRENAMIENTO_AJENO');

    const asignadosNuevo = await cliente()
      .get('/api/alumnos/asignados')
      .set('Cookie', nuevo)
      .expect(200);
    expect(
      asignadosNuevo.body.items.map((fila: { id: number }) => fila.id),
    ).toContain(escenario.alumno.id);
    const asignadosAnterior = await cliente()
      .get('/api/alumnos/asignados')
      .set('Cookie', anterior)
      .expect(200);
    expect(
      asignadosAnterior.body.items.map((fila: { id: number }) => fila.id),
    ).not.toContain(escenario.alumno.id);

    await cliente()
      .get(`/api/planes/vigente/${escenario.alumno.id}`)
      .set('Cookie', alumno)
      .expect(200);

    const cuerpoPlan = {
      fechaDesde: sumarDias(escenario.planVigente.fechaHasta, 1),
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
    };
    const sinAsignacion = await cliente()
      .post('/api/planes')
      .set('Cookie', anterior)
      .send(cuerpoPlan)
      .expect(403);
    expect(sinAsignacion.body.code).toBe('ALUMNO_NO_ASIGNADO');
    await cliente()
      .post('/api/planes')
      .set('Cookie', nuevo)
      .send(cuerpoPlan)
      .expect(201);
  });

  it('[ALUM-ASIG-08] [HU-23] busca profesores activos por nombre y pagina de a diez', async () => {
    const escenario = await preparar();
    const activos = Array.from({ length: 12 }, (_valor, indice) => {
      const numero = (indice + 1).toString().padStart(2, '0');
      return escenario.crearProfesor(
        `Pérez ${numero}`,
        `40${numero}`,
        undefined,
        `perez-${numero}@gym.test`,
      );
    });
    const inactivo = escenario.crearProfesor(
      'Pérez Inactivo',
      '4999',
      undefined,
      'perez-baja@gym.test',
    );
    inactivo.darDeBaja();
    Object.assign(inactivo, {
      deletedAt: ALTA,
      deletedById: escenario.admin.id,
      updatedAt: ALTA,
      updatedById: escenario.admin.id,
    });
    await escenario.em.flush();

    const primera = await cliente()
      .get('/api/profesores')
      .query({ estado: 'activo', nombre: 'Pérez' })
      .set('Cookie', escenario.acceso)
      .expect(200);
    expect(primera.body.items).toHaveLength(10);
    expect(primera.body).toMatchObject({ page: 1, limit: 10, totalPages: 2 });

    const segunda = await cliente()
      .get('/api/profesores')
      .query({ estado: 'activo', nombre: 'Pérez', page: 2 })
      .set('Cookie', escenario.acceso)
      .expect(200);
    expect(segunda.body.items).toHaveLength(2);
    expect(segunda.body.page).toBe(2);

    const ids = [...primera.body.items, ...segunda.body.items].map(
      (fila: { id: number }) => fila.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort((a, b) => a - b)).toEqual(
      activos.map((profesor) => profesor.id).sort((a, b) => a - b),
    );
    expect(ids).not.toContain(inactivo.id);

    const vacia = await cliente()
      .get('/api/profesores')
      .query({ estado: 'activo', nombre: 'ZZZ' })
      .set('Cookie', escenario.acceso)
      .expect(200);
    expect(vacia.body.items).toEqual([]);
  });

  it('[ALUM-ASIG-09] [HU-23] expone en la nómina el profesor actual y el asignado', async () => {
    const escenario = await preparar();

    expect(
      await filaDeNomina(escenario.alumno.id, escenario.acceso),
    ).toMatchObject({
      profesorAsignado: {
        id: escenario.profesor.id,
        nombre: escenario.profesor.nombre,
      },
    });

    await asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(200);

    expect(
      await filaDeNomina(escenario.alumno.id, escenario.acceso),
    ).toMatchObject({
      profesorAsignado: {
        id: escenario.otroProfesor.id,
        nombre: escenario.otroProfesor.nombre,
      },
    });
  });

  it('[ALUM-ASIG-11] [HU-23] audita la asignación y no altera otras entidades', async () => {
    const escenario = await preparar();
    const lector = baseDeDatos().em.fork();
    const perfilAntes = datosPerfil(await leerAlumno(escenario.alumno.id));
    const cuentaAntes = datosCuenta(
      await lector.findOneOrFail(Usuario, escenario.alumno.usuarioId, {
        filters: false,
      }),
    );
    const profesorAntes = datosPerfil(
      await lector.findOneOrFail(Profesor, escenario.profesor.id, {
        filters: false,
      }),
    );
    const otroProfesorAntes = datosPerfil(
      await lector.findOneOrFail(Profesor, escenario.otroProfesor.id, {
        filters: false,
      }),
    );
    const [planesAntes, entrenamientosAntes, cuentasAntes] = await Promise.all([
      lector.count(Plan),
      lector.count(Entrenamiento),
      lector.count(Usuario),
    ]);

    await asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).expect(200);

    const lectorFinal = baseDeDatos().em.fork();
    const guardado = await lectorFinal.findOneOrFail(
      Alumno,
      escenario.alumno.id,
      { filters: false },
    );
    expect(guardado).toMatchObject({
      ...perfilAntes,
      profesorAsignadoId: escenario.otroProfesor.id,
      updatedById: escenario.admin.id,
      updatedAt: expect.any(Date),
      deletedAt: null,
      deletedById: null,
    });
    expect(guardado.createdAt.getTime()).toBe(perfilAntes.createdAt.getTime());
    expect(guardado.createdById).toBe(perfilAntes.createdById);
    expect(guardado.updatedAt?.getTime()).toBeGreaterThanOrEqual(
      ALTA.getTime(),
    );
    expect(
      datosCuenta(
        await lectorFinal.findOneOrFail(Usuario, escenario.alumno.usuarioId, {
          filters: false,
        }),
      ),
    ).toEqual(cuentaAntes);
    expect(
      datosPerfil(
        await lectorFinal.findOneOrFail(Profesor, escenario.profesor.id, {
          filters: false,
        }),
      ),
    ).toEqual(profesorAntes);
    expect(
      datosPerfil(
        await lectorFinal.findOneOrFail(Profesor, escenario.otroProfesor.id, {
          filters: false,
        }),
      ),
    ).toEqual(otroProfesorAntes);
    expect(await lectorFinal.count(Plan)).toBe(planesAntes);
    expect(await lectorFinal.count(Entrenamiento)).toBe(entrenamientosAntes);
    expect(await lectorFinal.count(Usuario)).toBe(cuentasAntes);
  });

  function pausarAsignacion(alumnoId: number) {
    const listaParaGuardar = deferred();
    const continuar = deferred();
    let pausada = false;
    const repositorio = app.get<IAlumnoRepository>(ALUMNO_REPOSITORY);
    const guardar = repositorio.assignProfesor.bind(repositorio);
    const pausa = vi
      .spyOn(repositorio, 'assignProfesor')
      .mockImplementation(
        async (...args: Parameters<IAlumnoRepository['assignProfesor']>) => {
          if (args[0].id === alumnoId && !pausada) {
            pausada = true;
            listaParaGuardar.resolve();
            await continuar.promise;
          }
          return guardar(...args);
        },
      );
    return { listaParaGuardar, continuar, pausa };
  }

  async function esperarAsignacionEnCurso(
    primera: Promise<{ status: number }>,
    listaParaGuardar: Promise<void>,
  ) {
    await Promise.race([
      listaParaGuardar,
      primera.then(({ status }) => {
        throw new Error(`La asignación terminó antes de guardar (${status})`);
      }),
    ]);
  }

  it('[ALUM-ASIG-12] [HU-23] [RN-26] no confirma la asignación si el profesor de destino se da de baja', async () => {
    const escenario = await preparar();
    const { listaParaGuardar, continuar, pausa } = pausarAsignacion(
      escenario.alumno.id,
    );

    const primera = asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).then((respuesta) => respuesta);
    try {
      await esperarAsignacionEnCurso(primera, listaParaGuardar.promise);
      await cliente()
        .delete(`/api/profesores/${escenario.otroProfesor.id}`)
        .set('Cookie', escenario.acceso)
        .expect(204);
    } finally {
      continuar.resolve();
    }

    const respuesta = await primera;
    pausa.mockRestore();
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.code).toBe('CONFLICTO');
    const guardado = await leerAlumno(escenario.alumno.id);
    expect(guardado.profesorAsignadoId).toBe(escenario.profesor.id);
    expect(guardado.updatedAt).toBeNull();
  });

  it('[ALUM-ASIG-12] [HU-23] [RN-26] no confirma la asignación si el alumno se da de baja', async () => {
    const escenario = await preparar();
    const { listaParaGuardar, continuar, pausa } = pausarAsignacion(
      escenario.alumno.id,
    );

    const primera = asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).then((respuesta) => respuesta);
    try {
      await esperarAsignacionEnCurso(primera, listaParaGuardar.promise);
      await cliente()
        .delete(`/api/alumnos/${escenario.alumno.id}`)
        .set('Cookie', escenario.acceso)
        .expect(204);
    } finally {
      continuar.resolve();
    }

    const respuesta = await primera;
    pausa.mockRestore();
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.code).toBe('CONFLICTO');
    const guardado = await leerAlumno(escenario.alumno.id);
    expect(guardado.activo).toBe(false);
    expect(guardado.profesorAsignadoId).toBe(escenario.profesor.id);
    expect(guardado.updatedById).toBe(escenario.admin.id);
  });

  it('[ALUM-ASIG-12] [HU-23] [RN-26] no sobrescribe una reasignación simultánea', async () => {
    const escenario = await preparar();
    const { listaParaGuardar, continuar, pausa } = pausarAsignacion(
      escenario.alumno.id,
    );

    const primera = asignar(
      escenario.alumno.id,
      escenario.otroProfesor.id,
      escenario.acceso,
    ).then((respuesta) => respuesta);
    try {
      await esperarAsignacionEnCurso(primera, listaParaGuardar.promise);
      await asignar(
        escenario.alumno.id,
        escenario.profesorSinAlumnos.id,
        escenario.acceso,
      ).expect(200);
    } finally {
      continuar.resolve();
    }

    const respuesta = await primera;
    pausa.mockRestore();
    expect(respuesta.status).toBe(409);
    expect(respuesta.body.code).toBe('CONFLICTO');
    const guardado = await leerAlumno(escenario.alumno.id);
    expect(guardado.profesorAsignadoId).toBe(escenario.profesorSinAlumnos.id);
    expect(guardado.updatedById).toBe(escenario.admin.id);
  });
});
