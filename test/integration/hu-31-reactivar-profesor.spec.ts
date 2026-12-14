import { describe, expect, it, vi } from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../src/modules/profesores/domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../src/modules/profesores/profesores.repository-tokens.js';
import {
  ALTA,
  cookieDe,
  crearEscenarioBaja,
} from '../support/baja-escenarios.js';
import { deferred } from '../support/deferred.js';
import { usarAplicacionProfesores } from '../support/profesores-escenarios.js';

describe('HU 31 — Reactivar profesor', () => {
  const { cliente, lector, aplicacion } = usarAplicacionProfesores();
  const reactivar = (id: number) =>
    cliente().post(`/api/profesores/${id}/reactivar`);

  async function preparar(dadoDeBaja = true, password?: string) {
    const em = lector();
    const escenario = await crearEscenarioBaja(em);
    const { profesor, admin, alumno, alumnoSinPermiso, alumnoInactivo } =
      escenario;
    if (password !== undefined) {
      profesor.usuario.passwordHash = await new Argon2PasswordHasher().hash(
        password,
      );
    }
    if (dadoDeBaja) {
      const baja = {
        deletedAt: ALTA,
        deletedById: admin.id,
        updatedAt: ALTA,
        updatedById: admin.id,
      };
      profesor.darDeBaja();
      Object.assign(profesor, baja);
      Object.assign(profesor.usuario, baja);
      for (const desasignado of [alumno, alumnoSinPermiso, alumnoInactivo]) {
        desasignado.profesorAsignado = null;
      }
    }
    await em.flush();

    return {
      ...escenario,
      acceso: await cookieDe(admin),
      antes: await estadoPersistido(profesor.id),
    };
  }

  async function estadoPersistido(profesorId: number) {
    const em = lector();
    const profesor = await em.findOneOrFail(Profesor, profesorId);
    const usuario = await em.findOneOrFail(Usuario, profesor.usuarioId, {
      filters: false,
    });
    const alumnos = await em.findAll(Alumno, {
      filters: false,
      orderBy: { id: 'asc' },
    });
    return {
      profesor: {
        id: profesor.id,
        usuarioId: profesor.usuarioId,
        nombre: profesor.nombre,
        numeroDocumento: profesor.numeroDocumento,
        numeroTelefono: profesor.numeroTelefono,
        fechaNacimiento: profesor.fechaNacimiento,
        fechaIngreso: profesor.fechaIngreso,
        activo: profesor.activo,
        createdAt: profesor.createdAt,
        createdById: profesor.createdById,
        updatedAt: profesor.updatedAt,
        updatedById: profesor.updatedById,
        deletedAt: profesor.deletedAt,
        deletedById: profesor.deletedById,
      },
      usuario: {
        id: usuario.id,
        email: usuario.email,
        passwordHash: usuario.passwordHash,
        createdAt: usuario.createdAt,
        createdById: usuario.createdById,
        updatedAt: usuario.updatedAt,
        updatedById: usuario.updatedById,
        deletedAt: usuario.deletedAt,
        deletedById: usuario.deletedById,
      },
      asignaciones: alumnos.map(({ id, profesorAsignadoId }) => ({
        id,
        profesorAsignadoId,
      })),
      cantidadProfesores: await em.count(Profesor),
      cantidadUsuarios: await em.count(Usuario, {}, { filters: false }),
    };
  }

  function comprobarReactivacion(
    antes: Awaited<ReturnType<typeof estadoPersistido>>,
    despues: Awaited<ReturnType<typeof estadoPersistido>>,
    actorId: number,
  ) {
    const { updatedAt } = despues.profesor;
    expect(updatedAt).toBeInstanceOf(Date);
    expect(updatedAt?.getTime()).toBeGreaterThan(ALTA.getTime());
    const auditoria = {
      updatedAt,
      updatedById: actorId,
      deletedAt: null,
      deletedById: null,
    };
    expect(despues).toEqual({
      ...antes,
      profesor: { ...antes.profesor, ...auditoria, activo: true },
      usuario: { ...antes.usuario, ...auditoria },
    });
  }

  it('[PROF-REACT-01] [HU-31] [RN-27] [RN-34] reactiva el perfil y la misma cuenta sin reasignar alumnos ni perder el historial', async () => {
    const password = 'clave-habitual-del-profesor';
    const { acceso, admin, antes, planVigente, planHistorico, entrenamiento } =
      await preparar(true, password);
    const { id } = antes.profesor;
    const nomina = (estado: string) =>
      cliente()
        .get('/api/profesores')
        .set('Cookie', acceso)
        .query({ estado })
        .expect(200);
    const login = () =>
      cliente()
        .post('/api/auth/login')
        .send({ email: antes.usuario.email, password });
    expect((await nomina('baja')).body.items).toContainEqual(
      expect.objectContaining({ id, estado: 'baja', cantidadAlumnos: 0 }),
    );
    await login().expect(401);

    const respuesta = await reactivar(id).set('Cookie', acceso).expect(200);

    expect(respuesta.body).toEqual({
      id,
      mensaje: 'El profesor fue reactivado correctamente.',
    });
    expect((await nomina('activo')).body.items).toContainEqual(
      expect.objectContaining({ id, estado: 'activo', cantidadAlumnos: 0 }),
    );
    await login().expect(200);
    comprobarReactivacion(antes, await estadoPersistido(id), admin.id);
    const em = lector();
    const planes = await em.find(
      Plan,
      { profesor: id },
      { orderBy: { id: 'asc' } },
    );
    expect(planes.map(({ id }) => id)).toEqual(
      [planVigente.id, planHistorico.id].sort((a, b) => a - b),
    );
    const historial = await em.find(Entrenamiento, { plan: planVigente.id });
    expect(historial.map(({ id }) => id)).toEqual([entrenamiento.id]);
  });

  it.each([
    [409, 'PROFESOR_ACTIVO', 'El profesor no está dado de baja.'],
    [404, 'PROFESOR_NO_ENCONTRADO', 'El profesor no existe.'],
  ] as const)(
    '[PROF-REACT-02] [HU-31] rechaza el estado o identificador inválido (%s)',
    async (estado, code, message) => {
      const { profesor, acceso, antes } = await preparar(false);
      const id = estado === 404 ? 2_147_483_647 : profesor.id;

      const respuesta = await reactivar(id)
        .set('Cookie', acceso)
        .expect(estado);

      expect(respuesta.body).toMatchObject({ code, message });
      expect(await estadoPersistido(profesor.id)).toEqual(antes);
    },
  );

  it('[PROF-REACT-03] [HU-31] revierte el perfil y la cuenta si PostgreSQL rechaza una escritura', async () => {
    const { profesor, acceso, antes } = await preparar();
    const conexion = lector().getConnection();
    await conexion.execute(
      `alter table usuario add constraint prueba_rechaza_reactivacion_hu31 check (id <> ${profesor.usuarioId} or deleted_at is not null)`,
    );
    try {
      const respuesta = await reactivar(profesor.id)
        .set('Cookie', acceso)
        .expect(500);
      expect(respuesta.body.code).toBe('ERROR_INTERNO');
      expect(await estadoPersistido(profesor.id)).toEqual(antes);
    } finally {
      await conexion.execute(
        'alter table usuario drop constraint prueba_rechaza_reactivacion_hu31',
      );
    }
  });

  it.each([401, 403])(
    '[PROF-REACT-04] [HU-31] impide reactivar sin autorización (%s)',
    async (estado) => {
      const { profesor, alumnoSinPermiso, antes } = await preparar();
      const solicitud = reactivar(profesor.id);
      if (estado === 403)
        solicitud.set('Cookie', await cookieDe(alumnoSinPermiso.usuario));

      const respuesta = await solicitud.expect(estado);

      if (estado === 403) expect(respuesta.body.code).toBe('SIN_PERMISO');
      expect(await estadoPersistido(profesor.id)).toEqual(antes);
    },
  );

  it('[PROF-REACT-05] [HU-31] confirma una sola reactivación concurrente y conserva la auditoría del ganador', async () => {
    const { profesor, acceso, admin, otroAdmin, antes } = await preparar();
    const primeraLista = deferred();
    const continuar = deferred();
    const accesoPerdedor = await cookieDe(otroAdmin);
    const repositorio =
      aplicacion().get<IProfesorRepository>(PROFESOR_REPOSITORY);
    const guardar = repositorio.reactivateWithUsuario.bind(repositorio);
    const pausa = vi
      .spyOn(repositorio, 'reactivateWithUsuario')
      .mockImplementation(async (...args) => {
        if (args[0].updatedById === otroAdmin.id) {
          primeraLista.resolve();
          await continuar.promise;
        }
        return guardar(...args);
      });
    const primera = reactivar(profesor.id)
      .set('Cookie', accesoPerdedor)
      .then((respuesta) => respuesta);
    try {
      await Promise.race([
        primeraLista.promise,
        primera.then(({ status }) => {
          throw new Error(
            `La reactivación terminó antes de guardar (${status})`,
          );
        }),
      ]);
      await reactivar(profesor.id).set('Cookie', acceso).expect(200);
    } finally {
      continuar.resolve();
      try {
        await primera;
      } finally {
        pausa.mockRestore();
      }
    }
    expect(await primera).toMatchObject({
      status: 409,
      body: { code: 'CONFLICTO' },
    });
    comprobarReactivacion(antes, await estadoPersistido(profesor.id), admin.id);
  });
});
