import { describe, expect, it, vi } from 'vitest';
import { ALUMNO_REPOSITORY } from '../../src/modules/alumnos/alumnos.repository-tokens.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../src/modules/alumnos/domain/interfaces/alumno.repository.interface.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ALTA, cookieDe } from '../support/baja-escenarios.js';
import { deferred } from '../support/deferred.js';
import {
  crearFixturesProfesores,
  usarAplicacionProfesores,
} from '../support/profesores-escenarios.js';

const password = 'clave-habitual-del-alumno';
const originales = {
  nombre: 'Juan Pérez',
  numeroDocumento: '30123456',
  numeroTelefono: '3534123456',
  fechaNacimiento: '1985-03-15',
  email: 'juan.perez@gym.test',
};
const nuevos = {
  nombre: 'Juan Pablo Pérez',
  numeroDocumento: '30123457',
  numeroTelefono: '3534654321',
  fechaNacimiento: '1985-03-16',
  email: 'juan.pablo@gym.test',
  fechaIngreso: '2026-12-02T10:00:00.000Z',
  observaciones: 'Observación actualizada',
};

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

function datosAlumno(alumno: Alumno) {
  return { ...datosPerfil(alumno), observaciones: alumno.observaciones };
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

describe('HU 18 — Modificar alumno', () => {
  const { cliente, lector, aplicacion } = usarAplicacionProfesores();
  const modificar = (id: number) => cliente().put(`/api/alumnos/${id}`);
  const login = (email: string, clave: string) =>
    cliente().post('/api/auth/login').send({ email, password: clave });

  async function preparar() {
    const em = lector();
    const fixtures = crearFixturesProfesores(em, [
      NOMBRES_PERMISO.ALUMNO_EDITAR,
      NOMBRES_PERMISO.ALUMNO_CONSULTAR_NOMINA,
    ]);
    const profesorAsignado = fixtures.profesor('Martín Pérez', '100');
    const juan = fixtures.alumno(
      originales.nombre,
      originales.numeroDocumento,
      profesorAsignado,
      originales.email,
    );
    await em.flush();
    return {
      em,
      juan,
      profesorAsignado,
      admin: fixtures.admin,
      acceso: await cookieDe(fixtures.admin),
      crearProfesor: fixtures.profesor,
      crearAlumno: fixtures.alumno,
    };
  }

  async function leerCuenta(usuario: Usuario) {
    return lector().findOneOrFail(Usuario, usuario.id, { filters: false });
  }

  async function comprobarSinCambios(alumno: Alumno) {
    const guardado = await lector().findOneOrFail(Alumno, alumno.id, {
      filters: false,
      populate: ['profesorAsignado'],
    });
    expect(datosAlumno(guardado)).toEqual(datosAlumno(alumno));
    expect(guardado.usuarioId).toBe(alumno.usuarioId);
    expect(guardado.profesorAsignadoId).toBe(alumno.profesorAsignadoId);
    expect(datosCuenta(await leerCuenta(alumno.usuario))).toEqual(
      datosCuenta(alumno.usuario),
    );
  }

  it('[ALUM-MOD-01] [HU-18] recupera desde la nómina los datos editables del alumno buscado', async () => {
    const { juan, profesorAsignado, acceso } = await preparar();

    const { body } = await cliente()
      .get('/api/alumnos/nomina')
      .query({ nombre: 'juan' })
      .set('Cookie', acceso)
      .expect(200);

    expect(body.items).toContainEqual(
      expect.objectContaining({
        id: juan.id,
        nombre: juan.nombre,
        numeroDocumento: juan.numeroDocumento,
        numeroTelefono: juan.numeroTelefono,
        fechaNacimiento: juan.fechaNacimiento,
        fechaIngreso: ALTA.toISOString(),
        observaciones: null,
        email: juan.usuario.email,
        activo: true,
        profesorAsignado: {
          id: profesorAsignado.id,
          nombre: profesorAsignado.nombre,
        },
      }),
    );
  });

  it('[ALUM-MOD-02] [HU-18] modifica los datos personales y el email conservando identidad y profesor', async () => {
    const { juan, profesorAsignado, acceso, admin } = await preparar();

    const respuesta = await modificar(juan.id)
      .set('Cookie', acceso)
      .send(nuevos)
      .expect(200);
    expect(respuesta.body).toEqual({
      id: juan.id,
      mensaje: 'El alumno fue modificado correctamente.',
    });

    const { email, ...perfil } = nuevos;
    const guardado = await lector().findOneOrFail(Alumno, juan.id, {
      filters: false,
    });
    expect(guardado).toMatchObject({
      ...perfil,
      fechaIngreso: new Date(nuevos.fechaIngreso),
      activo: true,
      createdAt: juan.createdAt,
      createdById: juan.createdById,
      deletedAt: null,
      deletedById: null,
      updatedById: admin.id,
      updatedAt: expect.any(Date),
    });
    expect(guardado.id).toBe(juan.id);
    expect(guardado.usuarioId).toBe(juan.usuarioId);
    expect(guardado.profesorAsignadoId).toBe(profesorAsignado.id);
    expect(await leerCuenta(juan.usuario)).toMatchObject({
      ...datosCuenta(juan.usuario),
      email,
      updatedById: admin.id,
      updatedAt: guardado.updatedAt,
    });
    expect(
      datosPerfil(
        await lector().findOneOrFail(Profesor, profesorAsignado.id, {
          filters: false,
        }),
      ),
    ).toEqual(datosPerfil(profesorAsignado));
  });

  it.each([
    'nombre',
    'fechaNacimiento',
    'numeroDocumento',
    'numeroTelefono',
    'email',
  ] as const)(
    '[ALUM-MOD-03] [HU-18] rechaza la omisión de %s y conserva los datos',
    async (campo) => {
      const { juan, acceso } = await preparar();
      const { [campo]: _omitido, ...incompletos } = nuevos;

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send(incompletos)
        .expect(400);
      expect(respuesta.body.errores).toEqual(
        expect.arrayContaining([expect.objectContaining({ campo })]),
      );
      await comprobarSinCambios(juan);
    },
  );

  it.each([true, false])(
    '[ALUM-MOD-05] [HU-18] [RN-25] rechaza el documento de otro alumno (activo: %s)',
    async (activo) => {
      const { em, juan, acceso, admin, crearAlumno } = await preparar();
      const otro = crearAlumno('Otro', '32567890', null, 'otro@gym.test');
      await em.flush();
      if (!activo) {
        const baja = { deletedAt: ALTA, deletedById: admin.id };
        otro.darDeBaja();
        Object.assign(otro, baja);
        Object.assign(otro.usuario, baja);
        await em.flush();
      }

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...nuevos, numeroDocumento: otro.numeroDocumento })
        .expect(409);
      expect(respuesta.body.code).toBe('ALUMNO_DOCUMENTO_DUPLICADO');
      await comprobarSinCambios(juan);
      await comprobarSinCambios(otro);
    },
  );

  it.each([true, false])(
    '[ALUM-MOD-06] [HU-18] rechaza el email de otra cuenta (activa: %s)',
    async (activa) => {
      const { em, juan, acceso, admin, crearAlumno } = await preparar();
      const titular = crearAlumno(
        'Titular',
        '32567890',
        null,
        'martin@gym.test',
      );
      await em.flush();
      if (!activa) {
        const baja = { deletedAt: ALTA, deletedById: admin.id };
        titular.darDeBaja();
        Object.assign(titular, baja);
        Object.assign(titular.usuario, baja);
        await em.flush();
      }

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...nuevos, email: 'MARTIN@gym.test' })
        .expect(409);
      expect(respuesta.body.code).toBe('USUARIO_DUPLICADO');
      await comprobarSinCambios(juan);
      await comprobarSinCambios(titular);
    },
  );

  it('[ALUM-MOD-07] [HU-18] conserva documento y email propios al modificar otro dato', async () => {
    const { juan, acceso } = await preparar();

    await modificar(juan.id)
      .set('Cookie', acceso)
      .send({ ...originales, nombre: 'Juan Actualizado' })
      .expect(200);

    const guardado = await lector().findOneOrFail(Alumno, juan.id, {
      filters: false,
    });
    expect(guardado).toMatchObject({
      nombre: 'Juan Actualizado',
      numeroDocumento: originales.numeroDocumento,
    });
    expect(guardado.usuarioId).toBe(juan.usuarioId);
    expect(datosCuenta(await leerCuenta(juan.usuario))).toEqual(
      datosCuenta(juan.usuario),
    );
  });

  it('[ALUM-MOD-08] [HU-18] [RN-25] acepta un documento registrado solo por un profesor', async () => {
    const { em, juan, acceso, crearProfesor } = await preparar();
    const otroProfesor = crearProfesor(
      'Profesor Dos',
      '32567890',
      'profesor-dos@gym.test',
    );
    await em.flush();

    await modificar(juan.id)
      .set('Cookie', acceso)
      .send({ ...nuevos, numeroDocumento: otroProfesor.numeroDocumento })
      .expect(200);

    expect(await lector().findOneOrFail(Alumno, juan.id)).toMatchObject({
      numeroDocumento: otroProfesor.numeroDocumento,
    });
    expect(
      datosPerfil(
        await lector().findOneOrFail(Profesor, otroProfesor.id, {
          filters: false,
        }),
      ),
    ).toEqual(datosPerfil(otroProfesor));
    expect(datosCuenta(await leerCuenta(otroProfesor.usuario))).toEqual(
      datosCuenta(otroProfesor.usuario),
    );
  });

  it.each([
    ['profesorId', (id: number) => ({ profesorId: id })],
    ['profesorAsignado', (id: number) => ({ profesorAsignado: { id } })],
  ] as const)(
    '[ALUM-MOD-09] [HU-18] rechaza %s y conserva la asignación',
    async (campo, extra) => {
      const { em, juan, profesorAsignado, acceso, crearProfesor } =
        await preparar();
      const otroProfesor = crearProfesor(
        'Otro Profesor',
        '32567890',
        'otro-profesor@gym.test',
      );
      await em.flush();

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...nuevos, ...extra(otroProfesor.id) })
        .expect(400);
      expect(respuesta.body.errores).toEqual(
        expect.arrayContaining([expect.objectContaining({ campo })]),
      );
      await comprobarSinCambios(juan);
      expect(juan.profesorAsignadoId).toBe(profesorAsignado.id);
    },
  );

  it.each([
    ['omite fecha de ingreso', {}, ALTA, 'Observación original'],
    [
      'omite observaciones',
      { fechaIngreso: nuevos.fechaIngreso },
      new Date(nuevos.fechaIngreso),
      'Observación original',
    ],
    [
      'actualiza observaciones',
      { observaciones: 'Nueva observación' },
      ALTA,
      'Nueva observación',
    ],
    ['elimina observaciones', { observaciones: null }, ALTA, null],
  ] as const)(
    '[ALUM-MOD-10] [HU-18] %s sin perder el resto',
    async (_nombre, cambios, fechaEsperada, observacionesEsperadas) => {
      const { em, juan, acceso } = await preparar();
      juan.observaciones = 'Observación original';
      await em.flush();

      await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...originales, ...cambios })
        .expect(200);

      expect(await lector().findOneOrFail(Alumno, juan.id)).toMatchObject({
        fechaIngreso: fechaEsperada,
        observaciones: observacionesEsperadas,
      });
    },
  );

  it('[ALUM-MOD-11] [HU-18] modifica un alumno dado de baja sin reactivarlo ni perder su historial', async () => {
    const { em, juan, profesorAsignado, acceso, admin } = await preparar();
    const objetivo = em.create(ObjetivoPlan, {
      nombre: 'Fuerza',
      createdAt: ALTA,
    });
    const plan = em.create(Plan, {
      fechaDesde: '2026-01-01',
      fechaHasta: '2026-12-31',
      fechaRegistro: ALTA,
      numeroPlan: 1,
      alumno: juan,
      profesor: profesorAsignado,
      objetivo,
      createdAt: ALTA,
    });
    em.create(Entrenamiento, {
      fecha: new Date('2026-04-01T10:00:00Z'),
      comentario: null,
      plan,
      alumno: juan,
      createdAt: ALTA,
    });
    await em.flush();
    const hash = await new Argon2PasswordHasher().hash(password);
    juan.usuario.passwordHash = hash;
    await em.flush();
    const baja = {
      deletedAt: ALTA,
      deletedById: admin.id,
      updatedAt: ALTA,
      updatedById: admin.id,
    };
    juan.darDeBaja();
    Object.assign(juan, baja);
    Object.assign(juan.usuario, baja);
    await em.flush();

    await modificar(juan.id).set('Cookie', acceso).send(nuevos).expect(200);

    const guardado = await lector().findOneOrFail(Alumno, juan.id, {
      filters: false,
    });
    expect(guardado).toMatchObject({
      activo: false,
      deletedAt: ALTA,
      deletedById: admin.id,
      nombre: nuevos.nombre,
      numeroDocumento: nuevos.numeroDocumento,
      updatedById: admin.id,
      updatedAt: expect.any(Date),
    });
    const cuenta = await leerCuenta(juan.usuario);
    expect(cuenta).toMatchObject({
      email: nuevos.email,
      deletedAt: ALTA,
      deletedById: admin.id,
    });
    expect(cuenta.estaActivo()).toBe(false);
    const lectorFinal = lector();
    expect(await lectorFinal.count(Plan, { alumno: juan.id })).toBe(1);
    expect(await lectorFinal.count(Entrenamiento, { alumno: juan.id })).toBe(1);
    await login(nuevos.email, password).expect(401);
  });

  it.each([
    ['sin sesión', undefined, 401, undefined],
    ['alumno autenticado', 'alumno', 403, 'SIN_PERMISO'],
    ['profesor autenticado', 'profesor', 403, 'SIN_PERMISO'],
  ] as const)(
    '[ALUM-MOD-12] [HU-18] rechaza la modificación de un solicitante %s',
    async (_condicion, solicitante, estado, codigo) => {
      const { juan, profesorAsignado } = await preparar();
      const cookie =
        solicitante === 'alumno'
          ? await cookieDe(juan.usuario)
          : solicitante === 'profesor'
            ? await cookieDe(profesorAsignado.usuario)
            : undefined;
      const solicitud = modificar(juan.id).send(nuevos);
      if (cookie !== undefined) solicitud.set('Cookie', cookie);

      const respuesta = await solicitud.expect(estado);
      if (codigo !== undefined) expect(respuesta.body.code).toBe(codigo);
      await comprobarSinCambios(juan);
    },
  );

  it('[ALUM-MOD-13] [HU-18] conserva la contraseña y registra la auditoría de modificación', async () => {
    const { em, juan, acceso, admin } = await preparar();
    const hash = await new Argon2PasswordHasher().hash(password);
    juan.usuario.passwordHash = hash;
    await em.flush();

    await modificar(juan.id)
      .set('Cookie', acceso)
      .send({
        ...nuevos,
        numeroDocumento: '30999999',
        email: 'juan.nuevo@gym.test',
      })
      .expect(200);

    const guardado = await lector().findOneOrFail(Alumno, juan.id, {
      filters: false,
    });
    expect(guardado).toMatchObject({
      createdAt: juan.createdAt,
      createdById: juan.createdById,
      numeroDocumento: '30999999',
      updatedById: admin.id,
      updatedAt: expect.any(Date),
    });
    expect(await leerCuenta(juan.usuario)).toMatchObject({
      passwordHash: hash,
      createdAt: juan.usuario.createdAt,
      createdById: juan.usuario.createdById,
      email: 'juan.nuevo@gym.test',
      updatedById: admin.id,
      updatedAt: guardado.updatedAt,
    });
    await login(originales.email, password).expect(401);
    await login('juan.nuevo@gym.test', password).expect(200);
  });

  it.each([
    [
      'documento',
      { numeroDocumento: nuevos.numeroDocumento },
      'ALUMNO_DOCUMENTO_DUPLICADO',
    ],
    ['email', { email: nuevos.email }, 'USUARIO_DUPLICADO'],
  ] as const)(
    '[ALUM-MOD-14] [HU-18] [RN-25] revierte la edición cuando otra operación toma el mismo %s',
    async (_dato, compartido, codigo) => {
      const { em, juan, acceso, crearAlumno } = await preparar();
      const otro = crearAlumno('Otro', '32567890', null, 'otro@gym.test');
      await em.flush();
      const listaParaGuardar = deferred();
      const continuar = deferred();
      const repositorio =
        aplicacion().get<IAlumnoRepository>(ALUMNO_REPOSITORY);
      const guardar = repositorio.updateWithUsuario.bind(repositorio);
      const pausa = vi
        .spyOn(repositorio, 'updateWithUsuario')
        .mockImplementation(async (...args) => {
          if (args[0].id === juan.id) {
            listaParaGuardar.resolve();
            await continuar.promise;
          }
          return guardar(...args);
        });

      const primera = modificar(juan.id)
        .set('Cookie', acceso)
        .send(nuevos)
        .then((respuesta) => respuesta);
      const datosGanador = {
        nombre: 'Otro',
        numeroDocumento: '32567890',
        numeroTelefono: '3534000000',
        fechaNacimiento: '1985-03-15',
        email: 'otro@gym.test',
        ...compartido,
      };
      try {
        await Promise.race([
          listaParaGuardar.promise,
          primera.then(({ status }) => {
            throw new Error(
              `La primera edición terminó antes de guardar (${status})`,
            );
          }),
        ]);
        await modificar(otro.id)
          .set('Cookie', acceso)
          .send(datosGanador)
          .expect(200);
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
        body: { code: codigo },
      });
      await comprobarSinCambios(juan);
      expect(await lector().findOneOrFail(Alumno, otro.id)).toMatchObject({
        numeroDocumento: datosGanador.numeroDocumento,
      });
      expect((await leerCuenta(otro.usuario)).email).toBe(datosGanador.email);
    },
  );
});
