import type { INestApplication } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ALTA, cookieDe } from '../support/baja-escenarios.js';
import type { EntornoPostgres } from '../support/postgres.js';
import {
  cerrarPostgres,
  configuracionOrm,
  iniciarPostgres,
} from '../support/postgres.js';

const ruta = '/api/alumnos/nomina';

async function crearEscenario(entorno: EntornoPostgres) {
  const em = entorno.orm.em.fork();
  const rol = (nombre: string, permiso?: string) =>
    em.create(Rol, {
      nombre,
      createdAt: ALTA,
      permisos: permiso
        ? [em.create(Permiso, { nombre: permiso, createdAt: ALTA })]
        : [],
    });
  const rolOperador = rol('Operador de nómina', 'alumno:consultar-nomina');
  const rolAdministrador = rol('Administrador');
  const rolProfesor = rol('Profesor', NOMBRES_PERMISO.ALUMNO_CONSULTAR);
  const rolAlumno = rol('Alumno');
  const usuario = (nombre: string, rol: Rol) => {
    const cuenta = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol,
    });
    cuenta.createdAt = ALTA;
    em.persist(cuenta);
    return cuenta;
  };

  const administrador = usuario('administrador', rolAdministrador);
  const operador = usuario('operador', rolOperador);
  const operadorDeBaja = usuario('operador-baja', rolOperador);
  const profesor = Profesor.crear({
    usuario: usuario('profesor', rolProfesor),
    nombre: 'Martín Pérez',
    fechaNacimiento: '1980-01-01',
    numeroDocumento: '100',
    numeroTelefono: '123',
    fechaIngreso: ALTA,
  });
  profesor.createdAt = ALTA;
  em.persist(profesor);

  const alumno = (
    numero: number,
    nombre: string,
    profesorAsignado: Profesor | null,
  ) => {
    const perfil = Alumno.crear({
      usuario: usuario(`alumno-${numero}`, rolAlumno),
      nombre,
      fechaNacimiento: '2001-04-12',
      numeroDocumento: String(numero),
      numeroTelefono: '456',
      fechaIngreso: ALTA,
      profesorAsignado,
    });
    perfil.createdAt = ALTA;
    em.persist(perfil);
    return perfil;
  };

  const asignados = Array.from({ length: 11 }, (_, i) =>
    alumno(200 + i, 'Ana García', profesor),
  );
  const sinProfesor = alumno(211, 'Ana García', null);
  const otroNombre = alumno(212, 'Beatriz López', profesor);
  const bajaAsignado = asignados[0];
  await em.flush();

  const camposBaja = {
    deletedAt: ALTA,
    deletedById: administrador.id,
    updatedAt: ALTA,
    updatedById: administrador.id,
  };
  bajaAsignado.darDeBaja();
  for (const entidad of [bajaAsignado, bajaAsignado.usuario, operadorDeBaja]) {
    Object.assign(entidad, camposBaja);
  }
  await em.flush();

  return {
    asignados,
    sinProfesor,
    otroNombre,
    bajaAsignado,
    profesor,
    acceso: await cookieDe(operador),
    accesoAdministrador: await cookieDe(administrador),
    accesoProfesor: await cookieDe(profesor.usuario),
    accesoDeBaja: await cookieDe(operadorDeBaja),
  };
}

describe('HU 25 — Nómina de alumnos', () => {
  let entorno: EntornoPostgres;
  let app: INestApplication;
  let escenario: Awaited<ReturnType<typeof crearEscenario>>;

  beforeAll(async () => {
    entorno = await iniciarPostgres();
    await entorno.orm.migrator.up();
    escenario = await crearEscenario(entorno);
    const modulo = await Test.createTestingModule({
      imports: [
        MikroOrmModule.forRoot(
          configuracionOrm(entorno.container, { allowGlobalContext: false }),
        ),
        AlumnosModule,
      ],
    }).compile();
    app = modulo.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(crearValidationPipe());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  }, 180_000);

  afterAll(async () => {
    await app?.close();
    if (entorno) await cerrarPostgres(entorno);
  });

  const consultar = (query = '') =>
    request(app.getHttpServer())
      .get(`${ruta}${query}`)
      .set('Cookie', escenario.acceso);

  it('[HU-25] proyecta solo los campos del contrato, incluidas bajas y filas sin profesor', async () => {
    const { bajaAsignado, profesor, sinProfesor } = escenario;
    const { body } = await consultar('?nombre=%20%20&limit=100').expect(200);
    const esperado = (
      alumno: Alumno,
      activo: boolean,
      asignacion: { id: number; nombre: string } | null,
    ) => ({
      id: alumno.id,
      nombre: alumno.nombre,
      numeroDocumento: alumno.numeroDocumento,
      numeroTelefono: alumno.numeroTelefono,
      fechaNacimiento: '2001-04-12',
      fechaIngreso: ALTA.toISOString(),
      observaciones: null,
      email: alumno.usuario.email,
      activo,
      profesorAsignado: asignacion,
    });
    expect(body.items).toHaveLength(13);
    expect(body.items.at(-1)).toMatchObject({ id: escenario.otroNombre.id });
    expect(body.items).toContainEqual(
      esperado(bajaAsignado, false, {
        id: profesor.id,
        nombre: profesor.nombre,
      }),
    );
    expect(body.items).toContainEqual(esperado(sinProfesor, true, null));
  });

  it('[HU-25] intersecta nombre, estado y asignación y devuelve una página vacía si no hay coincidencias', async () => {
    const baja = await consultar(
      '?nombre=garcia&activo=false&conProfesor=true',
    ).expect(200);
    expect(baja.body.items.map((item: { id: number }) => item.id)).toEqual([
      escenario.bajaAsignado.id,
    ]);
    const sinProfesor = await consultar(
      '?nombre=GARCIA&activo=true&conProfesor=false',
    ).expect(200);
    expect(
      sinProfesor.body.items.map((item: { id: number }) => item.id),
    ).toEqual([escenario.sinProfesor.id]);
    const vacia = await consultar(
      '?page=2&limit=5&activo=false&conProfesor=false',
    ).expect(200);
    expect(vacia.body).toEqual({ items: [], page: 2, limit: 5, totalPages: 0 });
  });

  it('[HU-25] pagina los resultados con orden estable y cuenta solo las coincidencias', async () => {
    const ids = escenario.asignados
      .map(({ id }) => id)
      .concat(escenario.sinProfesor.id)
      .sort((a, b) => a - b);
    const primera = await consultar('?nombre=garcia').expect(200);
    expect(primera.body).toEqual({
      items: expect.any(Array),
      page: 1,
      limit: 10,
      totalPages: 2,
    });
    expect(primera.body.items.map((item: { id: number }) => item.id)).toEqual(
      ids.slice(0, 10),
    );
    const segunda = await consultar('?nombre=garcia&page=2&limit=4').expect(
      200,
    );
    expect(segunda.body).toEqual({
      items: expect.any(Array),
      page: 2,
      limit: 4,
      totalPages: 3,
    });
    expect(segunda.body.items.map((item: { id: number }) => item.id)).toEqual(
      ids.slice(4, 8),
    );

    const activosAsignados = escenario.asignados
      .map(({ id }) => id)
      .filter((id) => id !== escenario.bajaAsignado.id)
      .sort((a, b) => a - b);
    const filtros = '?nombre=garcia&activo=true&conProfesor=true&limit=5';
    const filtrada = await consultar(`${filtros}&page=2`).expect(200);
    expect(filtrada.body).toEqual({
      items: expect.any(Array),
      page: 2,
      limit: 5,
      totalPages: 2,
    });
    expect(filtrada.body.items.map((item: { id: number }) => item.id)).toEqual(
      activosAsignados.slice(5),
    );
    const fueraDeRango = await consultar(`${filtros}&page=3`).expect(200);
    expect(fueraDeRango.body).toEqual({
      items: [],
      page: 3,
      limit: 5,
      totalPages: 2,
    });
  });

  it.each([
    ['activo', 'si'],
    ['conProfesor', '0'],
    ['page', '0'],
    ['limit', '101'],
  ])('[HU-25] rechaza %s=%s con el contrato común', async (campo, valor) => {
    const { body } = await consultar(`?${campo}=${valor}`).expect(400);
    expect(body.errores).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo })]),
    );
  });

  it('[HU-25] [RN-34] exige sesión activa y el permiso propio de la nómina', async () => {
    const cliente = request(app.getHttpServer());
    await cliente.get(ruta).expect(401);
    await cliente.get(ruta).set('Cookie', escenario.accesoDeBaja).expect(401);
    await cliente
      .get(ruta)
      .set('Cookie', escenario.accesoAdministrador)
      .expect(403);
    await cliente.get(ruta).set('Cookie', escenario.accesoProfesor).expect(403);
    await consultar().expect(200);
  });

  it('[HU-22] mantiene el alcance y la respuesta de la consulta de alumnos asignados', async () => {
    const cliente = request(app.getHttpServer());
    const { body } = await cliente
      .get('/api/alumnos/asignados?nombre=Lopez')
      .set('Cookie', escenario.accesoProfesor)
      .expect(200);
    expect(body).toEqual({
      items: [
        {
          id: escenario.otroNombre.id,
          nombre: 'Beatriz López',
          activo: true,
          observaciones: null,
        },
      ],
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    await cliente
      .get('/api/alumnos/asignados')
      .set('Cookie', escenario.acceso)
      .expect(403);
  });
});
