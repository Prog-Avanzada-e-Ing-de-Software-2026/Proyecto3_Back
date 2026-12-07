import { MikroOrmModule } from '@mikro-orm/nestjs';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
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
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../../src/common/application/storage/object-storage.interface.js';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import {
  DEACTIVATE_ALUMNO_TRANSACTION,
  type IDeactivateAlumnoTransaction,
} from '../../src/modules/alumnos/application/use-cases/deactivate-alumno.transaction.interface.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { MikroOrmAlumnoRepository } from '../../src/modules/alumnos/infrastructure/repositories/mikro-orm-alumno.repository.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { leerConfiguracionSesion } from '../../src/modules/auth/infrastructure/config/jwt-config.js';
import { Argon2PasswordHasher } from '../../src/modules/auth/infrastructure/services/argon2-password-hasher.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { EjercicioRealizado } from '../../src/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { EntrenamientosModule } from '../../src/modules/entrenamientos/entrenamientos.module.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { PlanesModule } from '../../src/modules/planes/planes.module.js';
import {
  DEACTIVATE_PROFESOR_TRANSACTION,
  type IDeactivateProfesorTransaction,
} from '../../src/modules/profesores/application/use-cases/deactivate-profesor.transaction.interface.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from '../../src/modules/profesores/infrastructure/repositories/mikro-orm-profesor.repository.js';
import { deferred } from '../support/deferred.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';
import {
  cerrarS3Mock,
  iniciarS3Mock,
  type EntornoS3Mock,
} from '../support/s3mock.js';

const alta = new Date('2026-01-01T10:00:00Z');
const CLAVE_FOTO = 'ejercicios/sentadilla.png';
let s3mock: EntornoS3Mock;
let entorno: EntornoPostgres;
let app: INestApplication<App>;

async function prepararDatos() {
  const em = entorno.orm.em.fork();
  const permiso = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR,
    createdAt: alta,
  });
  const permisoCatalogo = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    createdAt: alta,
  });
  const rolAlumno = em.create(Rol, {
    nombre: 'Alumno',
    permisos: [permiso, permisoCatalogo],
    createdAt: alta,
  });
  const rolSinPermiso = em.create(Rol, {
    nombre: 'Sin permiso',
    createdAt: alta,
  });
  const crearUsuario = (nombre: string, rol: Rol) => {
    const usuario = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol,
    });
    usuario.createdAt = alta;
    return usuario;
  };

  const rolProfesor = em.create(Rol, {
    nombre: 'Profesor',
    permisos: [permiso],
    createdAt: alta,
  });
  const crearProfesor = (nombre: string, numeroDocumento: string) => {
    const perfil = Profesor.crear({
      usuario: crearUsuario(nombre, rolProfesor),
      nombre,
      fechaNacimiento: '1980-01-01',
      numeroDocumento,
      numeroTelefono: '123',
      fechaIngreso: alta,
    });
    perfil.createdAt = alta;
    em.persist(perfil);
    return perfil;
  };
  const profesor = crearProfesor('Profesor', '100');

  const crearAlumno = (
    nombre: string,
    numeroDocumento: string,
    rol = rolAlumno,
  ) => {
    const perfil = Alumno.crear({
      usuario: crearUsuario(nombre, rol),
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento,
      numeroTelefono: '456',
      fechaIngreso: alta,
    });
    perfil.createdAt = alta;
    em.persist(perfil);
    return perfil;
  };
  const alumno = crearAlumno('Alumno', '200');
  alumno.profesorAsignado = profesor;
  const sinProfesor = crearAlumno('SinProfesor', '201');
  const sinPermiso = crearAlumno('SinPermiso', '202', rolSinPermiso);
  const baja = crearAlumno('Baja', '203');
  baja.profesorAsignado = profesor;

  const objetivo = em.create(ObjetivoPlan, {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const planPara = (
    titular: Alumno,
    autor = profesor,
    numeroPlan = 1,
    fechaDesde = '2026-01-01',
    fechaHasta = '2026-12-31',
  ) =>
    em.create(Plan, {
      fechaDesde,
      fechaHasta,
      fechaRegistro: alta,
      numeroPlan,
      alumno: titular,
      profesor: autor,
      objetivo,
      createdAt: alta,
    });
  const plan = planPara(alumno);
  const planSinProfesor = planPara(sinProfesor);
  const planBaja = planPara(baja);
  const categoria = em.create(CategoriaEjercicio, {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const unidad = em.create(Unidad, { nombre: 'Repeticiones', createdAt: alta });
  const crearEjercicio = (nombre: string, foto: string | null = null) =>
    em.create(Ejercicio, { nombre, categoria, unidad, foto, createdAt: alta });
  const ejercicio = crearEjercicio('Sentadilla', CLAVE_FOTO);
  const sinFoto = crearEjercicio('Fondos');
  await em.flush();
  baja.darDeBaja();
  baja.deletedAt = alta;
  baja.deletedById = profesor.usuario.id;
  await em.flush();

  // Cada sesión pertenece al dueño del plan y puede compartir fecha con otra.
  const sesion = (
    fecha: string,
    asociado = plan,
    comentario: string | null = null,
  ) =>
    em.create(Entrenamiento, {
      fecha: new Date(fecha),
      comentario,
      plan: asociado,
      alumno: asociado.alumno,
      createdAt: alta,
    });

  const registrar = (
    entrenamiento: Entrenamiento,
    catalogo: Ejercicio,
    series: { cantidad: number; peso: number | null }[],
  ) => {
    const ejercicioRealizado = em.create(EjercicioRealizado, {
      entrenamiento,
      ejercicio: catalogo,
      createdAt: alta,
    });

    for (const serie of series) {
      em.create(Serie, { ...serie, ejercicioRealizado, createdAt: alta });
    }
  };

  return {
    em,
    profesor,
    alumno,
    sinProfesor,
    sinPermiso,
    baja,
    plan,
    planSinProfesor,
    planBaja,
    ejercicio,
    sinFoto,
    sesion,
    registrar,
    crearProfesor,
    crearAlumno,
    crearEjercicio,
    planPara,
  };
}

// El JWT de prueba pasa por el guard real. El permiso se resuelve desde PostgreSQL.
async function cookie(usuario: Usuario): Promise<string> {
  const { secretoAccess } = leerConfiguracionSesion();
  const jwt = await new JwtService().signAsync(
    { sub: usuario.id, tipo: 'access' },
    { secret: secretoAccess },
  );
  return `access=${jwt}`;
}

function historial(alumno: Alumno): string {
  return `/api/entrenamientos/historial/${alumno.id}`;
}

function detalleRuta(id: number): string {
  return `/api/entrenamientos/${id}`;
}

function ultimaCargaRuta(id: number | string): string {
  return `/api/entrenamientos/ultima-carga/${id}`;
}

function resumen({ id, fecha, plan }: Entrenamiento) {
  return {
    id,
    fecha: fecha.toISOString(),
    plan: { id: plan.id, numeroPlan: plan.numeroPlan },
  };
}
beforeAll(async () => {
  entorno = await iniciarPostgres();
  s3mock = await iniciarS3Mock();
  for (const [nombre, valor] of Object.entries(s3mock.variables))
    vi.stubEnv(nombre, valor);
  await entorno.orm.migrator.up();
  const modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(entorno.container, { allowGlobalContext: false }),
      ),
      AuthModule,
      AlumnosModule,
      EntrenamientosModule,
      PlanesModule,
    ],
  }).compile();
  app = modulo.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(crearValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.setGlobalPrefix('api');
  await app.init();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(entorno.orm);
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app?.close();
  if (s3mock) await cerrarS3Mock(s3mock);
  if (entorno) await cerrarPostgres(entorno);
  vi.unstubAllEnvs();
});

describe('Baja administrativa de alumnos', () => {
  const ruta = (id: number | string) => `/api/alumnos/${id}`;

  async function prepararBaja() {
    const datos = await prepararDatos();
    const { em } = datos;
    const permiso = em.create(Permiso, {
      nombre: NOMBRES_PERMISO.ALUMNO_ELIMINAR,
      createdAt: alta,
    });
    const rol = em.create(Rol, {
      nombre: 'Administrador',
      permisos: [permiso],
      createdAt: alta,
    });
    const admin = Usuario.crear({
      email: 'admin-baja@gym.test',
      passwordHash: 'hash',
      rol,
    });
    const otroAdmin = Usuario.crear({
      email: 'otro-admin-baja@gym.test',
      passwordHash: 'hash',
      rol,
    });
    admin.createdAt = alta;
    otroAdmin.createdAt = alta;
    em.persist([admin, otroAdmin]);
    await em.flush();
    return {
      ...datos,
      admin,
      otroAdmin,
      acceso: await cookie(admin),
      cliente: request(app.getHttpServer()),
    };
  }

  it('[HU-20] aplica los contratos de error sin modificar al alumno', async () => {
    const { cliente, acceso, alumno, sinPermiso, em } = await prepararBaja();
    await cliente.delete(ruta(alumno.id)).expect(401);
    const sinAcceso = await cliente
      .delete(ruta(alumno.id))
      .set('Cookie', await cookie(sinPermiso.usuario))
      .expect(403);
    expect(sinAcceso.body.code).toBe('SIN_PERMISO');
    await cliente.delete(ruta(0)).set('Cookie', acceso).expect(400);
    await cliente.delete(ruta(2_147_483_648)).set('Cookie', acceso).expect(400);
    const ausente = await cliente
      .delete(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(ausente.body.code).toBe('ALUMNO_NO_ENCONTRADO');
    const lector = em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      activo: true,
      updatedAt: null,
      deletedAt: null,
    });
    expect(await lector.findOneOrFail(Usuario, alumno.usuarioId)).toMatchObject(
      { updatedAt: null, deletedAt: null },
    );
  });

  it('[HU-20] [RN-29] [RN-34] audita ambas bajas, bloquea el acceso y conserva historial y asignación', async () => {
    const {
      cliente,
      acceso,
      admin,
      otroAdmin,
      alumno,
      profesor,
      em,
      plan,
      sesion,
    } = await prepararBaja();
    const historica = sesion('2026-04-01T10:00:00Z');
    const password = 'test-clave-hu20';
    const cuenta = alumno.usuario;
    cuenta.passwordHash = await new Argon2PasswordHasher().hash(password);
    profesor.usuario.rol.asignarPermiso(
      em.create(Permiso, {
        nombre: NOMBRES_PERMISO.PLAN_CONSULTAR,
        createdAt: alta,
      }),
    );
    await em.flush();

    const login = () =>
      cliente.post('/api/auth/login').send({ email: cuenta.email, password });
    const sesionPrevia = await login().expect(200);
    const cookies = (sesionPrevia.get('Set-Cookie') ?? []).map(
      (cookie) => cookie.split(';')[0],
    );
    const baja = await cliente
      .delete(ruta(alumno.id))
      .set('Cookie', acceso)
      .expect(204);
    expect(baja.text).toBe('');

    const repetida = await cliente
      .delete(ruta(alumno.id))
      .set('Cookie', await cookie(otroAdmin))
      .expect(409);
    expect(repetida.body.code).toBe('ALUMNO_YA_DADO_DE_BAJA');

    const lector = em.fork();
    const perfil = await lector.findOneOrFail(Alumno, alumno.id);
    const alumnos = new MikroOrmAlumnoRepository(lector.getRepository(Alumno));
    expect(await alumnos.findById(alumno.id)).toBeNull();
    expect(await alumnos.findByIdIncluyendoBaja(alumno.id)).toMatchObject({
      activo: false,
    });
    const usuario = await lector.findOneOrFail(Usuario, cuenta.id, {
      filters: false,
    });
    const auditoria = {
      createdAt: alta,
      deletedAt: perfil.deletedAt,
      updatedAt: perfil.deletedAt,
      deletedById: admin.id,
      updatedById: admin.id,
    };
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    expect(perfil).toMatchObject({
      ...auditoria,
      activo: false,
      createdById: alumno.createdById,
    });
    expect(usuario).toMatchObject({
      ...auditoria,
      createdById: cuenta.createdById,
    });
    expect(perfil.profesorAsignadoId).toBe(profesor.id);
    expect(await lector.count(Plan, { id: plan.id, alumno: alumno.id })).toBe(
      1,
    );
    expect(
      await lector.count(Entrenamiento, {
        id: historica.id,
        alumno: alumno.id,
      }),
    ).toBe(1);
    expect(await em.fork().findOne(Usuario, cuenta.id)).toBeNull();

    const nuevoLogin = await login().expect(401);
    expect(nuevoLogin.get('Set-Cookie')).toBeUndefined();
    const refresh = await cliente
      .post('/api/auth/refresh')
      .set('Cookie', cookies)
      .expect(401);
    expect(refresh.get('Set-Cookie')).toBeUndefined();
    await cliente.get('/api/auth/me').set('Cookie', cookies).expect(401);

    const planConservado = await cliente
      .get(`/api/planes/${plan.id}`)
      .set('Cookie', await cookie(profesor.usuario))
      .expect(200);
    expect(planConservado.body).toMatchObject({ id: plan.id });
  });

  it('[HU-20] ignora el cuerpo y audita la baja con el actor de la sesión', async () => {
    const { cliente, acceso, admin, otroAdmin, alumno, em } =
      await prepararBaja();
    const fechaDelCliente = new Date('2000-01-01T00:00:00Z');
    const body = {
      createdAt: fechaDelCliente,
      createdById: otroAdmin.id,
      updatedAt: fechaDelCliente,
      updatedById: otroAdmin.id,
      deletedAt: fechaDelCliente,
      deletedById: otroAdmin.id,
    };
    await cliente
      .delete(ruta(alumno.id))
      .set('Cookie', acceso)
      .send(body)
      .expect(204);

    const lector = em.fork();
    const perfil = await lector.findOneOrFail(Alumno, alumno.id);
    expect(perfil.updatedAt).toBeInstanceOf(Date);
    expect(perfil.updatedAt).not.toEqual(fechaDelCliente);
    const auditoria = {
      updatedById: admin.id,
      deletedById: admin.id,
      createdById: null,
      createdAt: alta,
      updatedAt: perfil.updatedAt,
      deletedAt: perfil.updatedAt,
    };
    expect(perfil).toMatchObject({
      activo: false,
      ...auditoria,
    });
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, { filters: false }),
    ).toMatchObject(auditoria);
  });

  it('[HU-20] conserva la auditoría del ganador de dos solicitudes de baja simultáneas', async () => {
    const { cliente, acceso, admin, otroAdmin, alumno, em } =
      await prepararBaja();
    const otroAcceso = await cookie(otroAdmin);
    const transaccion = app.get<IDeactivateAlumnoTransaction>(
      DEACTIVATE_ALUMNO_TRANSACTION,
    );
    const commit = transaccion.commit.bind(transaccion);
    const ambasListas = deferred();
    let preparadas = 0;
    vi.spyOn(transaccion, 'commit').mockImplementation(
      async (perfil, usuario) => {
        if (++preparadas === 2) ambasListas.resolve();
        await ambasListas.promise;
        return commit(perfil, usuario);
      },
    );
    const respuestas = await Promise.all(
      [acceso, otroAcceso].map((token) =>
        cliente.delete(ruta(alumno.id)).set('Cookie', token),
      ),
    );

    expect(
      respuestas.map(({ status }) => status).sort((a, b) => a - b),
    ).toEqual([204, 409]);
    expect(preparadas).toBe(2);
    expect(respuestas.find(({ status }) => status === 409)?.body.code).toBe(
      'ALUMNO_YA_DADO_DE_BAJA',
    );
    const ganador = respuestas[0].status === 204 ? admin : otroAdmin;
    const lector = em.fork();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      deletedById: ganador.id,
      updatedById: ganador.id,
    });
    expect(
      await lector.findOneOrFail(Usuario, alumno.usuarioId, { filters: false }),
    ).toMatchObject({ deletedById: ganador.id, updatedById: ganador.id });
  });

  it('[HU-20] revierte las dos bajas si falla la escritura de Usuario', async () => {
    const { cliente, acceso, alumno, em } = await prepararBaja();
    const conn = em.getConnection();
    await conn.execute(
      'alter table usuario add constraint prueba_rechaza_baja_usuario check (deleted_at is null)',
    );
    try {
      await cliente.delete(ruta(alumno.id)).set('Cookie', acceso).expect(500);

      const lector = em.fork();
      expect(
        await lector.findOneOrFail(Alumno, alumno.id, { filters: false }),
      ).toMatchObject({
        activo: true,
        deletedAt: null,
        deletedById: null,
        updatedAt: null,
        updatedById: null,
      });
      expect(
        await lector.findOneOrFail(Usuario, alumno.usuarioId, {
          filters: false,
        }),
      ).toMatchObject({
        deletedAt: null,
        deletedById: null,
        updatedAt: null,
        updatedById: null,
      });
    } finally {
      await conn.execute(
        'alter table usuario drop constraint prueba_rechaza_baja_usuario',
      );
    }
  });
});

describe('Baja administrativa de profesores', () => {
  const ruta = (id: number) => `/api/profesores/${id}`;

  async function prepararBaja() {
    const datos = await prepararDatos();
    const { em, alumno } = datos;
    const permiso = em.create(Permiso, {
      nombre: NOMBRES_PERMISO.PROFESOR_ELIMINAR,
      createdAt: alta,
    });
    alumno.usuario.rol.asignarPermiso(
      em.create(Permiso, {
        nombre: NOMBRES_PERMISO.PLAN_CONSULTAR,
        createdAt: alta,
      }),
    );
    const rol = em.create(Rol, {
      nombre: 'Administrador',
      permisos: [permiso],
      createdAt: alta,
    });
    const crearAdmin = (email: string) => {
      const admin = Usuario.crear({ email, passwordHash: 'hash', rol });
      admin.createdAt = alta;
      em.persist(admin);
      return admin;
    };
    const admin = crearAdmin('admin-profesor@gym.test');
    const otroAdmin = crearAdmin('otro-admin-profesor@gym.test');
    await em.flush();
    return {
      ...datos,
      admin,
      otroAdmin,
      acceso: await cookie(admin),
      cliente: request(app.getHttpServer()),
    };
  }

  it('[HU-21] exige permiso y valida el identificador; baja un profesor sin alumnos', async () => {
    const { em, crearProfesor, cliente, acceso, sinPermiso, admin } =
      await prepararBaja();
    const perfil = crearProfesor('Sin alumnos', '101');
    await em.flush();

    await cliente.delete(ruta(perfil.id)).expect(401);
    await cliente
      .delete(ruta(perfil.id))
      .set('Cookie', await cookie(sinPermiso.usuario))
      .expect(403);
    await cliente.delete(ruta(0)).set('Cookie', acceso).expect(400);
    const ausente = await cliente
      .delete(ruta(2_147_483_647))
      .set('Cookie', acceso)
      .expect(404);
    expect(ausente.body.code).toBe('PROFESOR_NO_ENCONTRADO');
    expect(await em.fork().findOneOrFail(Profesor, perfil.id)).toMatchObject({
      activo: true,
      deletedAt: null,
    });

    const baja = await cliente
      .delete(ruta(perfil.id))
      .set('Cookie', acceso)
      .send({ deletedById: sinPermiso.usuarioId })
      .expect(204);
    expect(baja.text).toBe('');
    expect(await em.fork().findOneOrFail(Profesor, perfil.id)).toMatchObject({
      activo: false,
      deletedById: admin.id,
    });
    const repetida = await cliente
      .delete(ruta(perfil.id))
      .set('Cookie', acceso)
      .expect(409);
    expect(repetida.body.code).toBe('PROFESOR_YA_DADO_DE_BAJA');
  });

  it('[HU-21] [RN-27] [RN-28] [RN-34] [RN-35] desasigna, revoca el acceso y conserva los planes e historial', async () => {
    const {
      em,
      profesor,
      alumno,
      baja,
      sinProfesor,
      plan,
      sesion,
      admin,
      acceso,
      cliente,
    } = await prepararBaja();
    const historica = sesion('2026-04-01T10:00:00Z');
    const password = 'test-clave-hu21';
    profesor.usuario.passwordHash = await new Argon2PasswordHasher().hash(
      password,
    );
    await em.flush();

    const login = () =>
      cliente
        .post('/api/auth/login')
        .send({ email: profesor.usuario.email, password });
    const sesionPrevia = await login().expect(200);
    const cookies = (sesionPrevia.get('Set-Cookie') ?? []).map(
      (valor) => valor.split(';')[0],
    );
    await cliente.delete(ruta(profesor.id)).set('Cookie', acceso).expect(204);

    const lector = em.fork();
    const profesores = new MikroOrmProfesorRepository(
      lector.getRepository(Profesor),
    );
    expect(
      await profesores.findActivoByUsuarioId(profesor.usuarioId),
    ).toBeNull();
    const perfil = await profesores.findByIdIncluyendoBaja(profesor.id);
    expect(perfil).not.toBeNull();
    if (perfil === null)
      throw new Error('Falta el perfil histórico del profesor.');
    expect(perfil.deletedAt).toBeInstanceOf(Date);
    const edicion = { updatedAt: perfil.deletedAt, updatedById: admin.id };
    const auditoria = {
      ...edicion,
      deletedAt: perfil.deletedAt,
      deletedById: admin.id,
      createdAt: alta,
    };
    expect(perfil).toMatchObject({
      ...auditoria,
      activo: false,
      createdById: profesor.createdById,
    });
    expect(
      await lector.findOneOrFail(Usuario, profesor.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({
      ...auditoria,
      createdById: profesor.usuario.createdById,
    });
    expect(await em.fork().findOne(Usuario, profesor.usuarioId)).toBeNull();
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      ...edicion,
      profesorAsignado: null,
      activo: true,
      deletedAt: null,
      deletedById: null,
      createdAt: alta,
    });
    expect(await lector.findOneOrFail(Alumno, baja.id)).toMatchObject({
      ...edicion,
      profesorAsignado: null,
      activo: false,
      deletedAt: alta,
      deletedById: profesor.usuarioId,
      createdAt: alta,
    });
    expect(await lector.findOneOrFail(Alumno, sinProfesor.id)).toMatchObject({
      updatedAt: null,
      updatedById: null,
    });
    expect(
      await lector.count(Plan, {
        id: plan.id,
        alumno: alumno.id,
        profesor: profesor.id,
      }),
    ).toBe(1);
    expect(
      await lector.count(Entrenamiento, {
        id: historica.id,
        alumno: alumno.id,
      }),
    ).toBe(1);

    const nuevaSesion = lector.create(Entrenamiento, {
      alumno: lector.getReference(Alumno, alumno.id),
      plan: lector.getReference(Plan, plan.id),
      fecha: new Date('2026-05-01T10:00:00Z'),
      createdAt: alta,
      createdById: alumno.usuarioId,
    });
    await lector.flush();

    const alumnoCookie = await cookie(alumno.usuario);
    await cliente
      .get(`/api/planes/${plan.id}`)
      .set('Cookie', alumnoCookie)
      .expect(200);
    await cliente
      .get(historial(alumno))
      .set('Cookie', alumnoCookie)
      .expect(200);
    await cliente
      .get(detalleRuta(nuevaSesion.id))
      .set('Cookie', alumnoCookie)
      .expect(200);
    await login().expect(401);
    await cliente.post('/api/auth/refresh').set('Cookie', cookies).expect(401);
    await cliente.get('/api/auth/me').set('Cookie', cookies).expect(401);
  });

  it('[HU-21] revierte el perfil y las asignaciones si no puede desactivar la cuenta', async () => {
    const { em, profesor, alumno, baja, cliente, acceso } =
      await prepararBaja();
    const conn = em.getConnection();
    await conn.execute(
      'alter table usuario add constraint prueba_rechaza_baja_profesor check (deleted_at is null)',
    );
    try {
      await cliente.delete(ruta(profesor.id)).set('Cookie', acceso).expect(500);
      const lector = em.fork();
      const sinCambios = {
        deletedAt: null,
        deletedById: null,
        updatedAt: null,
        updatedById: null,
      };
      expect(await lector.findOneOrFail(Profesor, profesor.id)).toMatchObject({
        ...sinCambios,
        activo: true,
      });
      expect(
        await lector.findOneOrFail(Usuario, profesor.usuarioId),
      ).toMatchObject(sinCambios);
      expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
        ...sinCambios,
        activo: true,
        profesorAsignadoId: profesor.id,
      });
      expect(await lector.findOneOrFail(Alumno, baja.id)).toMatchObject({
        activo: false,
        profesorAsignadoId: profesor.id,
        updatedAt: null,
        deletedAt: alta,
      });
    } finally {
      await conn.execute(
        'alter table usuario drop constraint prueba_rechaza_baja_profesor',
      );
    }
  });

  it('[HU-21] permite una sola baja concurrente y conserva al actor ganador', async () => {
    const { em, profesor, alumno, cliente, acceso, admin, otroAdmin } =
      await prepararBaja();
    const transaccion = app.get<IDeactivateProfesorTransaction>(
      DEACTIVATE_PROFESOR_TRANSACTION,
    );
    const commit = transaccion.commit.bind(transaccion);
    const ambasListas = deferred();
    let preparadas = 0;
    vi.spyOn(transaccion, 'commit').mockImplementation(async (...datos) => {
      if (++preparadas === 2) ambasListas.resolve();
      await ambasListas.promise;
      return commit(...datos);
    });
    const respuestas = await Promise.all(
      [acceso, await cookie(otroAdmin)].map((token) =>
        cliente.delete(ruta(profesor.id)).set('Cookie', token),
      ),
    );
    expect(
      respuestas.map(({ status }) => status).sort((a, b) => a - b),
    ).toEqual([204, 409]);
    expect(respuestas.find(({ status }) => status === 409)?.body.code).toBe(
      'PROFESOR_YA_DADO_DE_BAJA',
    );
    const ganador = respuestas[0].status === 204 ? admin.id : otroAdmin.id;
    const lector = em.fork();
    expect(await lector.findOneOrFail(Profesor, profesor.id)).toMatchObject({
      deletedById: ganador,
      updatedById: ganador,
    });
    expect(
      await lector.findOneOrFail(Usuario, profesor.usuarioId, {
        filters: false,
      }),
    ).toMatchObject({
      deletedById: ganador,
      updatedById: ganador,
    });
    expect(await lector.findOneOrFail(Alumno, alumno.id)).toMatchObject({
      profesorAsignado: null,
      updatedById: ganador,
    });
  });
});

describe('Consultas de entrenamientos', () => {
  it('devuelve el perfil propio con la referencia al profesor o null y exige un perfil activo', async () => {
    const { alumno, sinProfesor, baja, profesor } = await prepararDatos();
    const cliente = request(app.getHttpServer());
    const ruta = '/api/alumnos/me';
    const perfil = await cliente
      .get(ruta)
      .set('Cookie', await cookie(alumno.usuario))
      .expect(200);

    expect(perfil.body).toEqual({
      id: alumno.id,
      nombre: 'Alumno',
      fechaNacimiento: '2000-01-01',
      numeroDocumento: '200',
      numeroTelefono: '456',
      fechaIngreso: alta.toISOString(),
      observaciones: null,
      profesorAsignado: { id: profesor.id, nombre: profesor.nombre },
    });
    const otro = await cliente
      .get(ruta)
      .set('Cookie', await cookie(sinProfesor.usuario))
      .expect(200);
    expect(otro.body).toMatchObject({
      id: sinProfesor.id,
      profesorAsignado: null,
    });
    await cliente
      .get(ruta)
      .set('Cookie', await cookie(baja.usuario))
      .expect(403);
    await cliente.get(ruta).expect(401);
  });

  it.each(['con profesor', 'sin profesor'])(
    '[ENTR-HIST-01] consulta únicamente el historial propio %s',
    async (asignacion) => {
      const { em, plan, planSinProfesor, sesion } = await prepararDatos();
      const [titular, ajeno] =
        asignacion === 'con profesor'
          ? [plan, planSinProfesor]
          : [planSinProfesor, plan];
      const anterior = sesion('2026-04-01T10:00:00Z', titular);
      const reciente = sesion('2026-04-02T10:00:00Z', titular);
      sesion('2026-04-03T10:00:00Z', ajeno);
      await em.flush();

      const cliente = request(app.getHttpServer());
      const acceso = await cookie(titular.alumno.usuario);
      const lista = await cliente
        .get(historial(titular.alumno))
        .set('Cookie', acceso)
        .expect(200);
      expect(lista.body.items).toEqual([resumen(reciente), resumen(anterior)]);
      const detalle = await cliente
        .get(detalleRuta(anterior.id))
        .set('Cookie', acceso)
        .expect(200);
      expect(detalle.body).toMatchObject(resumen(anterior));
    },
  );

  it('[ENTR-HIST-02] permite consultar el historial y el detalle de cada alumno asignado', async () => {
    const { em, profesor, plan, sesion, crearAlumno, crearProfesor, planPara } =
      await prepararDatos();
    const segundo = crearAlumno('Segundo', '204');
    segundo.profesorAsignado = profesor;
    const otroProfesor = crearProfesor('OtroProfesor', '101');
    const tercero = crearAlumno('Tercero', '205');
    tercero.profesorAsignado = otroProfesor;
    const primera = sesion('2026-08-01T10:00:00Z', plan);
    const segunda = sesion('2026-08-02T10:00:00Z', planPara(segundo));
    const tercera = sesion(
      '2026-08-03T10:00:00Z',
      planPara(tercero, otroProfesor),
    );
    await em.flush();

    const cliente = request(app.getHttpServer());
    const acceso = await cookie(profesor.usuario);
    for (const registro of [primera, segunda]) {
      const lista = await cliente
        .get(historial(registro.alumno))
        .set('Cookie', acceso)
        .expect(200);
      expect(lista.body.items).toEqual([resumen(registro)]);
      const detalle = await cliente
        .get(detalleRuta(registro.id))
        .set('Cookie', acceso)
        .expect(200);
      expect(detalle.body).toMatchObject(resumen(registro));
    }
    await cliente.get(historial(tercero)).set('Cookie', acceso).expect(403);
    await cliente
      .get(detalleRuta(tercera.id))
      .set('Cookie', acceso)
      .expect(403);
  });

  it.each(['otro alumno', 'otro profesor', 'profesor sin asignación'])(
    '[ENTR-HIST-03] deniega el historial y detalle ajenos a %s',
    async (tipoActor) => {
      const {
        em,
        sinProfesor,
        profesor,
        crearProfesor,
        ejercicio,
        sesion,
        registrar,
        planSinProfesor,
      } = await prepararDatos();
      const actor =
        tipoActor === 'otro alumno'
          ? sinProfesor.usuario
          : tipoActor === 'otro profesor'
            ? crearProfesor('OtroProfesor', '101').usuario
            : profesor.usuario;
      const entrenamiento =
        tipoActor === 'profesor sin asignación'
          ? sesion('2026-04-02T10:00:00Z', planSinProfesor)
          : sesion('2026-04-02T10:00:00Z');
      registrar(entrenamiento, ejercicio, [{ cantidad: 8, peso: 22.5 }]);
      await em.flush();

      const getReadUrl = vi.spyOn(
        app.get<IObjectStorage>(OBJECT_STORAGE),
        'getReadUrl',
      );
      const cliente = request(app.getHttpServer());
      const acceso = await cookie(actor);
      for (const ruta of [
        historial(entrenamiento.alumno),
        detalleRuta(entrenamiento.id),
      ]) {
        const respuesta = await cliente
          .get(ruta)
          .set('Cookie', acceso)
          .expect(403);
        expect(respuesta.body).toEqual({
          statusCode: 403,
          code: 'ENTRENAMIENTO_AJENO',
          message: expect.any(String),
          requestId: expect.any(String),
        });
        expect(respuesta.text).not.toContain(
          entrenamiento.alumno.usuario.email,
        );
      }
      expect(getReadUrl).not.toHaveBeenCalled();
    },
  );

  it('[ENTR-HIST-04] [RN-29] [RN-34] [RN-35] conserva los entrenamientos de un alumno dado de baja y deniega su consulta', async () => {
    const { em, baja, profesor, planBaja, sesion } = await prepararDatos();
    const historica = sesion('2026-04-01T10:00:00Z', planBaja);
    await em.flush();

    const cliente = request(app.getHttpServer());
    const acceso = await cookie(profesor.usuario);
    for (const ruta of [historial(baja), detalleRuta(historica.id)]) {
      const respuesta = await cliente
        .get(ruta)
        .set('Cookie', acceso)
        .expect(403);
      expect(respuesta.body).toEqual({
        statusCode: 403,
        code: 'ALUMNO_ACTIVO_REQUERIDO',
        message: expect.any(String),
        requestId: expect.any(String),
      });
    }
    expect(
      await em.fork().findOne(Entrenamiento, historica.id, { filters: false }),
    ).toMatchObject({ id: historica.id, deletedAt: null });
  });

  it('exige una sesión con el permiso de consulta', async () => {
    const { alumno, sinPermiso } = await prepararDatos();
    const cliente = request(app.getHttpServer());
    await cliente.get(historial(alumno)).expect(401);
    const denegada = await cliente
      .get(historial(sinPermiso))
      .set('Cookie', await cookie(sinPermiso.usuario))
      .expect(403);
    expect(denegada.body.code).toBe('SIN_PERMISO');
  });

  it.each([9, 10, 11, 12])(
    '[ENTR-HIST-05] mantiene el orden, la fecha y el plan al paginar %i entrenamientos',
    async (total) => {
      const { em, alumno, profesor, plan, planPara, sesion } =
        await prepararDatos();
      plan.fechaHasta = '2026-02-06';
      // La exclusión de períodos se evalúa al escribir: persistir el recorte
      // antes de insertar el plan contiguo evita que este lote los solape.
      await em.flush();
      const siguientePlan = planPara(alumno, profesor, 2, '2026-02-07');
      const registros = Array.from({ length: total }, (_, indice) =>
        sesion(
          `2026-02-${String(indice + 1).padStart(2, '0')}T15:00:00Z`,
          indice < 6 ? plan : siguientePlan,
        ),
      );
      const eliminada = sesion('2026-02-15T15:00:00Z', siguientePlan);
      eliminada.deletedAt = alta;
      eliminada.deletedById = alumno.usuario.id;
      await em.flush();

      const items = registros.reverse().map(resumen);
      const cliente = request(app.getHttpServer());
      const acceso = await cookie(alumno.usuario);
      const primera = await cliente
        .get(historial(alumno))
        .set('Cookie', acceso)
        .expect(200);
      expect(primera.body).toEqual({
        items: items.slice(0, 10),
        page: 1,
        limit: 10,
        totalPages: Math.ceil(total / 10),
      });
      if (total > 10) {
        const segunda = await cliente
          .get(historial(alumno))
          .query({ page: 2 })
          .set('Cookie', acceso)
          .expect(200);
        expect(segunda.body).toEqual({
          items: items.slice(10),
          page: 2,
          limit: 10,
          totalPages: 2,
        });
      }
      if (total === 12) {
        const regreso = await cliente
          .get(historial(alumno))
          .query({ page: 1 })
          .set('Cookie', acceso)
          .expect(200);
        expect(regreso.body).toEqual(primera.body);
      }
    },
  );

  it('[ENTR-HIST-05] desempata fechas iguales por identificador descendente', async () => {
    const { em, alumno, sesion } = await prepararDatos();
    const anterior = sesion('2026-02-01T15:00:00Z');
    const reciente = sesion('2026-02-01T15:00:00Z');
    await em.flush();
    const resultado = await request(app.getHttpServer())
      .get(historial(alumno))
      .set('Cookie', await cookie(alumno.usuario))
      .expect(200);
    expect(resultado.body.items).toEqual([
      resumen(reciente),
      resumen(anterior),
    ]);
  });

  it.each([
    {
      caso: 'un día inclusivo',
      filtro: { fechaDesde: '2026-06-01', fechaHasta: '2026-06-01' },
      esperados: ['C', 'B'],
    },
    {
      caso: 'dos días inclusivos',
      filtro: { fechaDesde: '2026-05-31', fechaHasta: '2026-06-01' },
      esperados: ['C', 'B', 'A'],
    },
    {
      caso: 'solo desde',
      filtro: { fechaDesde: '2026-06-01' },
      esperados: ['D', 'C', 'B'],
    },
    {
      caso: 'solo hasta',
      filtro: { fechaHasta: '2026-06-01' },
      esperados: ['C', 'B', 'A'],
    },
    {
      caso: 'rango sin coincidencias',
      filtro: { fechaDesde: '2026-06-03', fechaHasta: '2026-06-04' },
      esperados: [],
    },
    {
      caso: 'quitar el filtro',
      filtro: {},
      prev: { fechaDesde: '2026-06-03', fechaHasta: '2026-06-04' },
      esperados: ['D', 'C', 'B', 'A'],
    },
    {
      caso: 'alumno sin entrenamientos',
      filtro: {},
      sinRegistros: true,
      esperados: [],
    },
  ] as const)(
    '[ENTR-HIST-06] filtra por fecha de Buenos Aires: $caso',
    async ({ filtro, esperados, ...variante }) => {
      const { em, alumno, sinProfesor, sesion } = await prepararDatos();
      const registros = {
        A: sesion('2026-05-31T23:59:59.999-03:00'),
        B: sesion('2026-06-01T00:00:00-03:00'),
        C: sesion('2026-06-01T23:59:59.999-03:00'),
        D: sesion('2026-06-02T00:00:00-03:00'),
      };
      await em.flush();

      const titular = 'sinRegistros' in variante ? sinProfesor : alumno;
      const cliente = request(app.getHttpServer());
      const acceso = await cookie(titular.usuario);
      const buscar = (query: object) =>
        cliente
          .get(historial(titular))
          .query(query)
          .set('Cookie', acceso)
          .expect(200);
      if ('prev' in variante && variante.prev) {
        const vacia = await buscar(variante.prev);
        expect(vacia.body).toEqual({
          items: [],
          page: 1,
          limit: 10,
          totalPages: 0,
        });
      }
      const respuesta = await buscar(filtro);
      expect(respuesta.body).toEqual({
        items: esperados.map((clave) => resumen(registros[clave])),
        page: 1,
        limit: 10,
        totalPages: esperados.length > 0 ? 1 : 0,
      });
    },
  );

  it.each([
    {
      campo: 'fechaHasta',
      caso: 'rango invertido',
      query: { fechaDesde: '2026-06-02', fechaHasta: '2026-06-01' },
    },
    {
      campo: 'fechaDesde',
      caso: 'fecha inexistente',
      query: { fechaDesde: '2026-02-30' },
    },
    {
      campo: 'fechaHasta',
      caso: 'formato de fecha incorrecto',
      query: { fechaHasta: '01/06/2026' },
    },
    { campo: 'page', caso: 'página cero', query: { page: 0 } },
    { campo: 'page', caso: 'página fraccionaria', query: { page: 1.5 } },
    { campo: 'limit', caso: 'límite cero', query: { limit: 0 } },
    { campo: 'limit', caso: 'límite superior a cien', query: { limit: 101 } },
    {
      campo: 'alumnoId',
      caso: 'identificador de alumno cero',
      ruta: '/api/entrenamientos/historial/0',
    },
    {
      campo: 'entrenamientoId',
      caso: 'identificador de entrenamiento alfabético',
      ruta: '/api/entrenamientos/abc',
    },
  ])(
    '[ENTR-HIST-07] rechaza $caso e identifica $campo',
    async ({ campo, query, ruta }) => {
      const { em, alumno, sesion } = await prepararDatos();
      sesion('2026-06-01T15:00:00Z');
      await em.flush();
      const respuesta = await request(app.getHttpServer())
        .get(ruta ?? historial(alumno))
        .query(query ?? {})
        .set('Cookie', await cookie(alumno.usuario))
        .expect(400);
      expect(respuesta.body.errores).toContainEqual(
        expect.objectContaining({ campo }),
      );
    },
  );

  it.each([
    { conFoto: true, caso: 'con foto vigente' },
    { conFoto: false, caso: 'sin foto' },
  ])(
    '[ENTR-HIST-08] [RN-39] devuelve detalle y series por ejercicio $caso',
    async ({ conFoto }) => {
      const { em, alumno, plan, ejercicio, sinFoto, sesion, registrar } =
        await prepararDatos();
      if (!conFoto) ejercicio.foto = null;
      const entrenamiento = sesion(
        '2026-04-02T10:00:00Z',
        plan,
        'Sesión completa',
      );
      const series = [
        { cantidad: 8, peso: 22.5 },
        { cantidad: 10, peso: 0 },
        { cantidad: 12, peso: null },
      ];
      const fondos = [{ cantidad: 8, peso: null }];
      registrar(entrenamiento, ejercicio, series);
      registrar(entrenamiento, sinFoto, fondos);
      await em.flush();

      const storage = app.get<IObjectStorage>(OBJECT_STORAGE);
      const contenido = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwSpkGAAH4AS3k7SvZAAAAAElFTkSuQmCC',
        'base64',
      );
      if (conFoto)
        await storage.upload({
          key: CLAVE_FOTO,
          body: contenido,
          contentType: 'image/png',
        });
      const cliente = request(app.getHttpServer());
      const acceso = await cookie(alumno.usuario);
      const lista = await cliente
        .get(historial(alumno))
        .set('Cookie', acceso)
        .expect(200);
      expect(lista.body.items).toEqual([resumen(entrenamiento)]);
      const respuesta = await cliente
        .get(detalleRuta(entrenamiento.id))
        .set('Cookie', acceso)
        .expect(200);
      expect(respuesta.body).toEqual({
        ...resumen(entrenamiento),
        comentario: 'Sesión completa',
        ejercicios: [
          {
            nombre: 'Sentadilla',
            categoria: 'Fuerza',
            foto: conFoto ? expect.any(String) : null,
            series,
          },
          { nombre: 'Fondos', categoria: 'Fuerza', foto: null, series: fondos },
        ],
      });
      if (conFoto) {
        const imagen = await fetch(respuesta.body.ejercicios[0].foto);
        expect(imagen.status).toBe(200);
        expect(Buffer.from(await imagen.arrayBuffer())).toEqual(contenido);
      }
    },
  );

  it('[ENTR-HIST-09] informa cuando el entrenamiento solicitado no existe', async () => {
    const { alumno } = await prepararDatos();
    const respuesta = await request(app.getHttpServer())
      .get(detalleRuta(9999))
      .set('Cookie', await cookie(alumno.usuario))
      .expect(404);
    expect(respuesta.body.code).toBe('ENTRENAMIENTO_NO_ENCONTRADO');
  });

  it('[ENTR-ULTCARG-1] busca por nombre y consulta la carga del ejercicio encontrado', async () => {
    const { em, alumno, sesion, registrar, crearEjercicio } =
      await prepararDatos();
    const piernas = crearEjercicio('Extensión de piernas');
    const espalda = crearEjercicio('Extensión de espalda');
    const entrenamiento = sesion('2026-07-02T21:00:00Z');
    const series = [{ cantidad: 5, peso: 27.5 }];
    registrar(entrenamiento, piernas, series);
    registrar(entrenamiento, espalda, [{ cantidad: 8, peso: 40 }]);
    await em.flush();

    const cliente = request(app.getHttpServer());
    const acceso = await cookie(alumno.usuario);
    const resultados = await cliente
      .get('/api/ejercicios')
      .query({ nombre: 'piernas' })
      .set('Cookie', acceso)
      .expect(200);
    expect(resultados.body.items).toEqual([
      expect.objectContaining({ id: piernas.id, nombre: piernas.nombre }),
    ]);
    const carga = await cliente
      .get(ultimaCargaRuta(resultados.body.items[0].id))
      .set('Cookie', acceso)
      .expect(200);
    expect(carga.body).toEqual({
      ultimaCarga: { fecha: entrenamiento.fecha.toISOString(), series },
    });
  });

  it.each([
    'ejercicio distinto',
    'entrenamiento ajeno',
    'sesión anterior del mismo día',
  ])(
    '[ENTR-ULTCARG-2] conserva todas las series de la última ejecución propia ante %s',
    async (variante) => {
      const {
        em,
        alumno,
        profesor,
        plan,
        planPara,
        planSinProfesor,
        ejercicio,
        crearEjercicio,
        sesion,
        registrar,
      } = await prepararDatos();
      plan.fechaHasta = '2026-07-05';
      // Igual que en la paginación: el recorte debe persistirse antes del alta
      // contigua para que la restricción de exclusión no vea un solapamiento.
      await em.flush();
      const nuevoPlan = planPara(alumno, profesor, 2, '2026-07-06');
      const anterior = sesion('2026-07-01T18:00:00-03:00');
      const ultima = sesion('2026-07-02T18:00:00-03:00');
      const series = [
        { cantidad: 5, peso: 27.5 },
        { cantidad: 8, peso: 0 },
        { cantidad: 6, peso: null },
      ];
      registrar(anterior, ejercicio, [{ cantidad: 3, peso: 60 }]);
      registrar(ultima, ejercicio, series);
      if (variante === 'ejercicio distinto') {
        registrar(
          sesion('2026-07-03T18:00:00-03:00'),
          crearEjercicio('Peso muerto'),
          [{ cantidad: 7, peso: 35 }],
        );
      } else if (variante === 'entrenamiento ajeno') {
        registrar(
          sesion('2026-07-03T18:00:00-03:00', planSinProfesor),
          ejercicio,
          [{ cantidad: 10, peso: 40 }],
        );
      } else {
        registrar(sesion('2026-07-02T10:00:00-03:00'), ejercicio, [
          { cantidad: 4, peso: 20 },
        ]);
      }
      const eliminada = sesion('2026-07-07T18:00:00-03:00', nuevoPlan);
      eliminada.deletedAt = alta;
      eliminada.deletedById = alumno.usuario.id;
      registrar(eliminada, ejercicio, [{ cantidad: 8, peso: 50 }]);
      await em.flush();

      const respuesta = await request(app.getHttpServer())
        .get(ultimaCargaRuta(ejercicio.id))
        .set('Cookie', await cookie(alumno.usuario))
        .expect(200);
      expect(respuesta.body).toEqual({
        ultimaCarga: { fecha: ultima.fecha.toISOString(), series },
      });
    },
  );

  it.each([
    'sin entrenamientos',
    'con otro ejercicio',
    'con ejecución de otro alumno',
  ])('[ENTR-ULTCARG-3] devuelve última carga vacía %s', async (variante) => {
    const {
      em,
      alumno,
      planSinProfesor,
      ejercicio,
      sinFoto,
      sesion,
      registrar,
    } = await prepararDatos();
    if (variante === 'con otro ejercicio') {
      registrar(sesion('2026-07-03T15:00:00Z'), sinFoto, [
        { cantidad: 5, peso: 10 },
      ]);
    }
    if (variante === 'con ejecución de otro alumno') {
      registrar(sesion('2026-07-03T15:00:00Z', planSinProfesor), ejercicio, [
        { cantidad: 5, peso: 10 },
      ]);
    }
    await em.flush();

    const respuesta = await request(app.getHttpServer())
      .get(ultimaCargaRuta(ejercicio.id))
      .set('Cookie', await cookie(alumno.usuario))
      .expect(200);
    expect(respuesta.body).toEqual({ ultimaCarga: null });
  });

  it.each(['inexistente', 'dado de baja'])(
    '[ENTR-ULTCARG-4] informa que un ejercicio %s no está disponible',
    async (variante) => {
      const { em, alumno, ejercicio, sesion, registrar } =
        await prepararDatos();
      registrar(sesion('2026-07-03T15:00:00Z'), ejercicio, [
        { cantidad: 5, peso: 10 },
      ]);
      const ejercicioId = variante === 'inexistente' ? 9999 : ejercicio.id;
      if (variante === 'dado de baja') {
        ejercicio.deletedAt = alta;
        ejercicio.deletedById = alumno.usuario.id;
      }
      await em.flush();

      const respuesta = await request(app.getHttpServer())
        .get(ultimaCargaRuta(ejercicioId))
        .set('Cookie', await cookie(alumno.usuario))
        .expect(404);
      expect(respuesta.body.code).toBe('EJERCICIO_NO_ENCONTRADO');
    },
  );

  it.each(['0', '-1', '1.5', 'abc'])(
    '[ENTR-ULTCARG-5] rechaza un identificador de ejercicio inválido (%s)',
    async (id) => {
      const { alumno } = await prepararDatos();
      const respuesta = await request(app.getHttpServer())
        .get(ultimaCargaRuta(id))
        .set('Cookie', await cookie(alumno.usuario))
        .expect(400);
      expect(respuesta.body.errores).toContainEqual(
        expect.objectContaining({ campo: 'ejercicioId' }),
      );
      expect(respuesta.body).not.toHaveProperty('ultimaCarga');
    },
  );

  it('exige un perfil de alumno activo al consultar última carga', async () => {
    const { profesor, ejercicio } = await prepararDatos();
    const respuesta = await request(app.getHttpServer())
      .get(ultimaCargaRuta(ejercicio.id))
      .set('Cookie', await cookie(profesor.usuario))
      .expect(403);
    expect(respuesta.body.code).toBe('ALUMNO_ACTIVO_REQUERIDO');
  });
});
