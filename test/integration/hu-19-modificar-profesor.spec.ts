import { describe, expect, it, vi } from 'vitest';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../src/modules/profesores/domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../src/modules/profesores/profesores.repository-tokens.js';
import { ALTA, cookieDe } from '../support/baja-escenarios.js';
import { deferred } from '../support/deferred.js';
import {
  crearFixturesProfesores,
  usarAplicacionProfesores,
} from '../support/profesores-escenarios.js';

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
};

function datosPerfil(profesor: Profesor | Alumno) {
  const {
    nombre,
    numeroDocumento,
    numeroTelefono,
    fechaNacimiento,
    fechaIngreso,
    activo,
    createdAt,
    createdById,
    updatedAt,
    updatedById,
    deletedAt,
    deletedById,
  } = profesor;
  return {
    nombre,
    numeroDocumento,
    numeroTelefono,
    fechaNacimiento,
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

describe('HU 19 — Modificar profesor', () => {
  const { cliente, lector, aplicacion } = usarAplicacionProfesores();
  const modificar = (id: number) => cliente().put(`/api/profesores/${id}`);
  const login = (email: string, password: string) =>
    cliente().post('/api/auth/login').send({ email, password });

  async function preparar() {
    const em = lector();
    const fixtures = crearFixturesProfesores(
      em,
      NOMBRES_PERMISO.PROFESOR_EDITAR,
    );
    const juan = fixtures.profesor(
      originales.nombre,
      originales.numeroDocumento,
      originales.email,
    );
    await em.flush();
    return { em, juan, acceso: await cookieDe(fixtures.admin), ...fixtures };
  }

  async function leerCuenta(usuario: Usuario) {
    return lector().findOneOrFail(Usuario, usuario.id, { filters: false });
  }

  async function comprobarSinCambios(profesor: Profesor) {
    const guardado = await lector().findOneOrFail(Profesor, profesor.id);
    expect(datosPerfil(guardado)).toEqual(datosPerfil(profesor));
    expect(guardado.usuarioId).toBe(profesor.usuarioId);
    expect(datosCuenta(await leerCuenta(profesor.usuario))).toEqual(
      datosCuenta(profesor.usuario),
    );
  }

  it('[PROF-MOD-01] [HU-19] [RN-32] actualiza el perfil y permite acceder con el nuevo email y la misma contraseña', async () => {
    const { em, juan, acceso, admin } = await preparar();
    const password = 'clave-habitual-del-profesor';
    juan.usuario.passwordHash = await new Argon2PasswordHasher().hash(password);
    await em.flush();

    const respuesta = await modificar(juan.id)
      .set('Cookie', acceso)
      .send(nuevos)
      .expect(200);
    expect(respuesta.body).toEqual({
      id: juan.id,
      mensaje: 'El profesor fue modificado correctamente.',
    });
    const { email, fechaIngreso, ...perfil } = nuevos;
    const guardado = await lector().findOneOrFail(Profesor, juan.id);
    expect(guardado).toMatchObject({
      ...perfil,
      fechaIngreso: new Date(fechaIngreso),
      activo: true,
      createdAt: juan.createdAt,
      createdById: juan.createdById,
      deletedAt: null,
      deletedById: null,
      updatedById: admin.id,
      updatedAt: expect.any(Date),
    });
    expect(guardado.usuarioId).toBe(juan.usuarioId);
    expect(await leerCuenta(juan.usuario)).toMatchObject({
      ...datosCuenta(juan.usuario),
      email,
      updatedById: admin.id,
      updatedAt: guardado.updatedAt,
    });
    await login(originales.email, password).expect(401);
    await login(email, password).expect(200);
  });

  it('[PROF-MOD-02] [HU-19] conserva la fecha de ingreso omitida, el email y el documento', async () => {
    const { juan, acceso } = await preparar();
    await modificar(juan.id)
      .set('Cookie', acceso)
      .send({ ...originales, numeroTelefono: nuevos.numeroTelefono })
      .expect(200);

    expect(await lector().findOneOrFail(Profesor, juan.id)).toMatchObject({
      numeroTelefono: nuevos.numeroTelefono,
      numeroDocumento: originales.numeroDocumento,
      fechaIngreso: juan.fechaIngreso,
    });
    expect(datosCuenta(await leerCuenta(juan.usuario))).toEqual(
      datosCuenta(juan.usuario),
    );
  });

  it.each([
    'nombre',
    'fechaNacimiento',
    'numeroDocumento',
    'numeroTelefono',
    'email',
  ] as const)(
    '[PROF-MOD-03] [HU-19] rechaza la omisión de %s',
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

  it.each(['alumno activo', 'profesor activo', 'usuario de baja'] as const)(
    '[PROF-MOD-04] [HU-19] [RN-32] rechaza el email de un %s',
    async (tipo) => {
      const { em, juan, acceso, admin, alumno, profesor } = await preparar();
      const email = 'martin@gym.test';
      const titular =
        tipo === 'alumno activo'
          ? alumno('Martín', '32567890', null, email)
          : profesor('Martín', '32567890', email);
      await em.flush();
      if (tipo === 'usuario de baja') {
        titular.darDeBaja();
        for (const entidad of [titular, titular.usuario]) {
          Object.assign(entidad, { deletedAt: ALTA, deletedById: admin.id });
        }
        await em.flush();
      }

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...nuevos, email: 'MARTIN@gym.test' })
        .expect(409);
      expect(respuesta.body.code).toBe('USUARIO_DUPLICADO');
      await comprobarSinCambios(juan);
      expect(datosCuenta(await leerCuenta(titular.usuario))).toEqual(
        datosCuenta(titular.usuario),
      );
    },
  );

  it.each([true, false])(
    '[PROF-MOD-05] [HU-19] [RN-25] rechaza el documento de otro profesor (activo: %s)',
    async (activo) => {
      const { em, juan, acceso, admin, profesor } = await preparar();
      const martin = profesor('Martín', '32567890');
      await em.flush();
      if (!activo) {
        martin.darDeBaja();
        for (const entidad of [martin, martin.usuario]) {
          Object.assign(entidad, { deletedAt: ALTA, deletedById: admin.id });
        }
        await em.flush();
      }

      const respuesta = await modificar(juan.id)
        .set('Cookie', acceso)
        .send({ ...nuevos, numeroDocumento: martin.numeroDocumento })
        .expect(409);
      expect(respuesta.body.code).toBe('PROFESOR_DOCUMENTO_DUPLICADO');
      await comprobarSinCambios(juan);
      await comprobarSinCambios(martin);
    },
  );

  it.each([
    ['PROF-MOD-04', 'RN-32', { email: nuevos.email }, 'USUARIO_DUPLICADO'],
    [
      'PROF-MOD-05',
      'RN-25',
      { numeroDocumento: nuevos.numeroDocumento },
      'PROFESOR_DOCUMENTO_DUPLICADO',
    ],
  ] as const)(
    '[%s] [HU-19] [%s] rechaza una de dos escrituras concurrentes por el mismo dato',
    async (_caso, _regla, compartido, codigo) => {
      const { em, juan, acceso, profesor } = await preparar();
      const martin = profesor('Martín', '32567890');
      await em.flush();
      const listaParaGuardar = deferred();
      const continuar = deferred();
      const repositorio =
        aplicacion().get<IProfesorRepository>(PROFESOR_REPOSITORY);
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
        ...nuevos,
        email: 'martin-nuevo@gym.test',
        numeroDocumento: '32567891',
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
        await modificar(martin.id)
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
      expect(await lector().findOneOrFail(Profesor, martin.id)).toMatchObject({
        numeroDocumento: datosGanador.numeroDocumento,
      });
      expect(await leerCuenta(martin.usuario)).toMatchObject({
        email: datosGanador.email,
      });
    },
  );

  it('[PROF-MOD-06] [HU-19] [RN-25] acepta un documento usado solo por un alumno', async () => {
    const { em, juan, acceso, alumno } = await preparar();
    const ana = alumno('Ana', '32567890');
    await em.flush();
    await modificar(juan.id)
      .set('Cookie', acceso)
      .send({ ...originales, numeroDocumento: ana.numeroDocumento })
      .expect(200);

    expect(await lector().findOneOrFail(Profesor, juan.id)).toMatchObject({
      numeroDocumento: ana.numeroDocumento,
    });
    expect(await lector().findOneOrFail(Alumno, ana.id)).toMatchObject(
      datosPerfil(ana),
    );
    expect(datosCuenta(await leerCuenta(ana.usuario))).toEqual(
      datosCuenta(ana.usuario),
    );
    expect(datosCuenta(await leerCuenta(juan.usuario))).toEqual(
      datosCuenta(juan.usuario),
    );
  });

  it('[PROF-MOD-07] [HU-19] conserva el estado y la auditoría de baja al editar', async () => {
    const { em, juan, acceso, admin } = await preparar();
    juan.darDeBaja();
    const baja = { deletedAt: ALTA, deletedById: admin.id };
    Object.assign(juan, baja);
    Object.assign(juan.usuario, baja);
    await em.flush();

    await modificar(juan.id).set('Cookie', acceso).send(nuevos).expect(200);
    expect(await lector().findOneOrFail(Profesor, juan.id)).toMatchObject({
      ...baja,
      activo: false,
      nombre: nuevos.nombre,
      numeroDocumento: nuevos.numeroDocumento,
    });
    const cuenta = await leerCuenta(juan.usuario);
    expect(cuenta).toMatchObject({ ...baja, email: nuevos.email });
    expect(cuenta.estaActivo()).toBe(false);
  });

  it('[PROF-MOD-08] [HU-19] rechaza un id inexistente sin crear registros', async () => {
    const { acceso, juan } = await preparar();
    const respuesta = await modificar(2_147_483_647)
      .set('Cookie', acceso)
      .send(nuevos)
      .expect(404);
    expect(respuesta.body.code).toBe('PROFESOR_NO_ENCONTRADO');
    const em = lector();
    expect(await em.count(Profesor)).toBe(1);
    expect(await em.count(Usuario, {}, { filters: false })).toBe(2);
    await comprobarSinCambios(juan);
  });

  it.each([401, 403])(
    '[PROF-MOD-09] [HU-19] rechaza la edición sin autorización (%s)',
    async (estado) => {
      const { juan } = await preparar();
      const solicitud = modificar(juan.id).send(nuevos);
      if (estado === 403) solicitud.set('Cookie', await cookieDe(juan.usuario));
      const respuesta = await solicitud.expect(estado);
      if (estado === 403) expect(respuesta.body.code).toBe('SIN_PERMISO');
      await comprobarSinCambios(juan);
    },
  );

  it.each([
    ['usuario', "email <> 'juan.pablo@gym.test'"],
    ['profesor', "numero_documento <> '30123457'"],
  ] as const)(
    '[PROF-MOD-10] [HU-19] revierte toda la edición si falla la escritura de %s',
    async (tabla, condicion) => {
      const { em, juan, acceso } = await preparar();
      const conexion = em.getConnection();
      await conexion.execute(
        `alter table ${tabla} add constraint prueba_rechaza_edicion_hu19 check (${condicion})`,
      );
      try {
        const respuesta = await modificar(juan.id)
          .set('Cookie', acceso)
          .send(nuevos)
          .expect(500);
        expect(respuesta.body.code).toBe('ERROR_INTERNO');
        await comprobarSinCambios(juan);
      } finally {
        await conexion.execute(
          `alter table ${tabla} drop constraint prueba_rechaza_edicion_hu19`,
        );
      }
    },
  );
});
