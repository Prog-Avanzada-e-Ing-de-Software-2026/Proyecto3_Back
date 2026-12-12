import { RequestContext } from '@mikro-orm/postgresql';
import { runSeed } from '../../src/seeder/registry.js';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from 'vitest';
import { SeguimientoModule } from '../../src/modules/seguimiento/seguimiento.module.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import {
  iniciarPostgres,
  cerrarPostgres,
  configuracionOrm,
  vaciarTablas,
  type EntornoPostgres,
} from '../../test/support/postgres.js';
import {
  cerrarS3Mock,
  iniciarS3Mock,
  type EntornoS3Mock,
} from '../../test/support/s3mock.js';
import {
  cookie,
  prepararDatosEntrenamientos,
} from '../../test/support/datos-entrenamientos.js';
import { historialAlex } from '../../test/support/seguimiento/historial-alex.js';
import type { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
let entorno: EntornoPostgres;
let storage: EntornoS3Mock;
let app: INestApplication;
const rango = { fechaDesde: '2026-06-11', fechaHasta: '2026-12-11' };
beforeAll(async () => {
  entorno = await iniciarPostgres();
  storage = await iniciarS3Mock();
  for (const [k, v] of Object.entries(storage.variables)) vi.stubEnv(k, v);
  await entorno.orm.migrator.up();
  const modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(entorno.container, { allowGlobalContext: false }),
      ),
      AuthModule,
      SeguimientoModule,
    ],
  }).compile();
  app = modulo.createNestApplication();
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(crearValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  await app.init();
}, 180000);
afterAll(async () => {
  await app?.close();
  if (storage) await cerrarS3Mock(storage);
  if (entorno) await cerrarPostgres(entorno);
  vi.unstubAllEnvs();
});
afterEach(() => vi.useRealTimers());
async function prepararEscenario() {
  const base = await prepararDatosEntrenamientos(entorno);
  const {
    alumno: Alex,
    profesor: Juan,
    sinProfesor: Lucas,
    ejercicio: sentadilla,
    em,
    plan,
    crearProfesor,
    crearAlumno,
    crearEjercicio,
    planPara,
    registrar,
    sesion,
  } = base;
  const Marcos = crearProfesor('Marcos', '105'),
    Laura = crearProfesor('Laura', '106');
  const Pedro = crearAlumno('Pedro', '205'),
    Ale = crearAlumno('Ale', '206'),
    Bruno = crearAlumno('Bruno', '207');
  Pedro.profesorAsignado = Juan;
  Ale.profesorAsignado = Marcos;
  Bruno.profesorAsignado = Laura;
  const ejercicios = {
    'Press de banca': crearEjercicio('Press de banca'),
    Dominadas: crearEjercicio('Dominadas'),
    Sentadilla: sentadilla,
    'Press militar': crearEjercicio('Press militar'),
  };
  plan.fechaDesde = '2026-06-01';
  plan.fechaHasta = '2026-06-30';
  await em.flush();
  const planesAlex = [
    plan,
    ...['07', '08', '10', '11', '12'].map((mes, i) =>
      planPara(
        Alex,
        Juan,
        i + 2,
        '2026-' + mes + '-01',
        new Date(Date.UTC(2026, Number(mes), 0)).toISOString().slice(0, 10),
      ),
    ),
  ];
  for (const s of historialAlex) {
    const asociado = planesAlex.find(
      (p) => p.fechaDesde <= s.dia && p.fechaHasta >= s.dia,
    )!;
    const e = sesion(s.fecha.toISOString(), asociado);
    for (const nombre of [
      'Press de banca',
      'Dominadas',
      'Sentadilla',
    ] as const) {
      const series = s.ejercicios[nombre];
      if (series.length)
        registrar(
          e,
          ejercicios[nombre],
          series.map(([peso, cantidad]) => ({ peso, cantidad })),
        );
    }
  }
  const planPedro = planPara(Pedro),
    planAle = planPara(Ale, Marcos),
    planBruno = planPara(Bruno, Laura);
  for (const [i, dia] of ['2026-07-05', '2026-11-15'].entries()) {
    registrar(sesion(dia + 'T18:00-03:00', planPedro), sentadilla, [
      { peso: 50, cantidad: 8 },
    ]);
    registrar(
      sesion(dia + 'T18:00-03:00', planAle),
      ejercicios['Press de banca'],
      [{ peso: i ? 160 : 150, cantidad: i ? 5 : 8 }],
    );
  }
  registrar(
    sesion('2026-11-10T18:00-03:00', planBruno),
    ejercicios['Press de banca'],
    [
      { peso: 60, cantidad: 8 },
      { peso: 65, cantidad: 6 },
    ],
  );
  registrar(
    sesion('2026-12-01T18:00-03:00', planBruno),
    ejercicios['Press de banca'],
    [
      { peso: 70, cantidad: 5 },
      { peso: 65, cantidad: 10 },
    ],
  );
  await em.flush();
  return {
    actores: { Alex, Juan, Marcos, Laura, Pedro, Ale, Lucas, Bruno },
    ejercicios,
    em,
  };
}
let datos: Awaited<ReturnType<typeof prepararEscenario>>;
beforeEach(async () => {
  await vaciarTablas(entorno.orm);
  vi.useFakeTimers({
    toFake: ['Date'],
    now: new Date('2026-12-11T18:00:00-03:00'),
  });
  datos = await prepararEscenario();
});
async function cliente(usuario: Usuario) {
  const token = await cookie(usuario);
  return (ruta: string) =>
    request(app.getHttpServer())
      .get('/api/seguimiento/' + ruta)
      .set('Cookie', token);
}
function rutas(
  alumno: number,
  ejercicio = datos.ejercicios['Press de banca'].id,
) {
  return [
    'asistencias/' + alumno,
    'record/' + alumno + '/' + ejercicio,
    'evolucion/' + alumno + '/' + ejercicio,
  ] as const;
}
it.each(['Alex', 'Juan'] as const)(
  '[HU 11–13, RN-34] revoca las tres consultas al retirar el permiso de %s y las habilita al restituirlo',
  async (nombre) => {
    const usuario = datos.actores[nombre].usuario;
    const { rol } = usuario;
    await datos.em.populate(rol, ['permisos']);
    const permiso = rol.permisos
      .getItems()
      .find((p) => p.nombre === NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR)!;
    const get = await cliente(usuario);
    const urls = rutas(datos.actores.Alex.id);
    for (const ruta of urls) await get(ruta).query(rango).expect(200);

    rol.quitarPermiso(permiso);
    await datos.em.flush();
    for (const ruta of urls) {
      const respuesta = await get(ruta).query(rango).expect(403);
      expect(respuesta.body.code).toBe('SIN_PERMISO');
    }

    rol.asignarPermiso(permiso);
    await datos.em.flush();
    for (const ruta of urls) await get(ruta).query(rango).expect(200);
  },
);
it.each([
  ['Alex', 'Alex', false, 50, 'E35', 45],
  ['Juan', 'Alex', false, 50, 'E35', 45],
  ['Juan', 'Pedro', false, 2, 'Sin récord', 0],
  ['Pedro', 'Pedro', false, 2, 'Sin récord', 0],
  ['Marcos', 'Ale', false, 2, '160 × 5, 2026-11-15', 2],
  ['Lucas', 'Lucas', false, 0, 'Sin récord', 0],
  ['Alex', 'Pedro', false, null, 'No se devuelve', null],
  ['Pedro', 'Alex', false, null, 'No se devuelve', null],
  ['Alex', 'Ale', false, null, 'No se devuelve', null],
  ['Juan', 'Ale', false, null, 'No se devuelve', null],
  ['Juan', 'Lucas', false, null, 'No se devuelve', null],
  ['Marcos', 'Alex', false, null, 'No se devuelve', null],
  ['Juan', 'Alex', true, null, 'No se devuelve', null],
] as const)(
  '[SEG-COM-01] %s consulta a %s (reasignación %s)',
  async (actor, alumno, reasignar, asistencias, record, evolucion) => {
    const personas = datos.actores;
    if (reasignar) {
      personas.Alex.profesorAsignado = personas.Marcos;
      await datos.em.flush();
    }
    const get = await cliente(personas[actor].usuario);
    const [a, r, e] = rutas(personas[alumno].id);
    if (asistencias === null) {
      for (const ruta of [a, r, e]) {
        const respuesta = await get(ruta).expect(403);
        for (const campo of ['fechas', 'series', 'record'])
          expect(respuesta.body).not.toHaveProperty(campo);
      }
      return;
    }
    expect((await get(a).query(rango).expect(200)).body.fechas).toHaveLength(
      asistencias,
    );
    const marca =
      record === 'Sin récord'
        ? null
        : record === 'E35'
          ? {
              fecha: historialAlex[34].fecha.toISOString(),
              peso: 100,
              cantidad: 8,
            }
          : { fecha: '2026-11-15T21:00:00.000Z', peso: 160, cantidad: 5 };
    await get(r).expect(200, { record: marca });
    expect((await get(e).query(rango).expect(200)).body.series).toHaveLength(
      evolucion!,
    );
  },
);
it('[SEG-COM-03] conserva el historial de Bruno para Laura y revoca la sesión previa', async () => {
  const { Bruno, Laura } = datos.actores;
  const previo = await cliente(Bruno.usuario);
  const urls = rutas(Bruno.id);
  await previo(urls[0]).query(rango).expect(200);
  Bruno.darDeBaja();
  Bruno.deletedAt = new Date();
  Bruno.deletedById = Laura.usuario.id;
  Bruno.usuario.deletedAt = new Date();
  Bruno.usuario.deletedById = Laura.usuario.id;
  await datos.em.flush();
  const get = await cliente(Laura.usuario);
  for (const ruta of urls) await previo(ruta).expect(401);
  const marcas = [
    { fecha: '2026-11-10T21:00:00.000Z', peso: 65, cantidad: 6 },
    { fecha: '2026-12-01T21:00:00.000Z', peso: 70, cantidad: 5 },
  ];
  await get(urls[0])
    .query(rango)
    .expect(200, { fechas: marcas.map((m) => m.fecha) });
  await get(urls[1]).expect(200, { record: marcas[1] });
  await get(urls[2])
    .query(rango)
    .expect(200, { series: marcas, primera: marcas[0], ultima: marcas[1] });
});
it.each([
  ['2026-06-11', '2026-12-11', 200],
  ['2026-12-11', '2026-12-11', 200],
  ['2024-02-29', '2024-03-01', 200],
  ['2026-12-11', '2026-12-10', 400],
  ['2026-02-29', '2026-03-01', 400],
  ['2026-11-31', '2026-12-11', 400],
  ['11/06/2026', '2026-12-11', 400],
  ['2026-06-11', 'abc', 400],
] as const)(
  '[SEG-COM-04] valida desde %s hasta %s',
  async (fechaDesde, fechaHasta, estado) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    const [a, , e] = rutas(Alex.id);
    for (const ruta of [a, e])
      await get(ruta).query({ fechaDesde, fechaHasta }).expect(estado);
  },
);
it.each([
  [
    'agrupamiento anual en asistencias',
    'asistencias/ALUMNO',
    { agruparPor: 'año' },
    400,
  ],
  [
    'agrupamiento trimestral en evolución',
    'evolucion/ALUMNO/EJERCICIO',
    { agruparPor: 'trimestre' },
    400,
  ],
  ['ejercicio inexistente en récord', 'record/ALUMNO/2147483647', {}, 404],
  [
    'ejercicio inexistente en evolución',
    'evolucion/ALUMNO/2147483647',
    {},
    404,
  ],
  ['ruta de evolución sin ejercicio', 'evolucion/ALUMNO', {}, 404],
  ['identificador cero en récord', 'record/ALUMNO/0', {}, 400],
  ['identificador de alumno no numérico', 'asistencias/abc', {}, 400],
] as const)(
  '[SEG-COM-08] rechaza %s',
  async (_ejemplo, plantilla, filtros, estado) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    const ruta = plantilla
      .replace('ALUMNO', String(Alex.id))
      .replace('EJERCICIO', String(datos.ejercicios['Press de banca'].id));
    await get(ruta).query(filtros).expect(estado);
  },
);
it.each([
  [
    '2026-06-11',
    '2026-12-11',
    [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
      22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
      40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50,
    ],
  ],
  ['2026-06-11', '2026-06-30', [1, 2, 3, 4, 5, 6, 7]],
  ['2026-06-30', '2026-07-01', [7, 8]],
  ['2026-07-01', '2026-07-31', [8, 9, 10, 11, 12, 13, 14, 15, 16]],
  ['2026-07-05', '2026-07-06', [9, 10]],
  ['2026-07-06', '2026-07-12', [10, 11, 12]],
  ['2026-07-13', '2026-07-19', []],
  ['2026-07-31', '2026-08-03', [16, 17, 18, 19]],
  ['2026-08-01', '2026-08-31', [17, 18, 19, 20, 21, 22, 23, 24]],
  ['2026-08-31', '2026-10-01', [24, 25]],
  ['2026-09-01', '2026-09-30', []],
  ['2026-10-01', '2026-10-31', [25, 26, 27, 28, 29, 30, 31, 32, 33]],
  ['2026-10-31', '2026-11-02', [33, 34, 35]],
  ['2026-11-01', '2026-11-30', [34, 35, 36, 37, 38, 39, 40, 41, 42, 43]],
  [
    '2026-11-11',
    '2026-12-11',
    [38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50],
  ],
  ['2026-12-01', '2026-12-11', [44, 45, 46, 47, 48, 49, 50]],
  ['2026-12-11', '2026-12-11', [49, 50]],
  ['2026-06-10', '2026-06-10', []],
] as const)(
  '[SEG-ASIST-02] lista las sesiones entre %s y %s',
  async (fechaDesde, fechaHasta, ids) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    await get(rutas(Alex.id)[0])
      .query({ fechaDesde, fechaHasta })
      .expect(200, {
        fechas: ids.map((id) => historialAlex[id - 1].fecha.toISOString()),
      });
  },
);
it.each([
  [
    'SEG-ASIST-03',
    'semana',
    [
      2, 2, 2, 3, 3, 0, 2, 4, 2, 0, 2, 1, 1, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2,
      5, 3,
    ],
  ],
  ['SEG-ASIST-04', 'mes', [7, 9, 8, 0, 9, 10, 7]],
] as const)(
  '[%s] cuenta las asistencias por %s',
  async (_caso, agruparPor, esperadas) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    const { body } = await get(rutas(Alex.id)[0])
      .query({ ...rango, agruparPor })
      .expect(200);
    expect(
      body.agrupacion.map((g: { cantidad: number }) => g.cantidad),
    ).toEqual(esperadas);
  },
);
it('[SEG-ASIST-06] [RN-40] conserva las mismas 50 fechas al cambiar el agrupamiento', async () => {
  const { Alex } = datos.actores;
  const get = await cliente(Alex.usuario);
  for (const agruparPor of ['semana', 'mes', 'ninguno']) {
    const { body } = await get(rutas(Alex.id)[0])
      .query({ ...rango, agruparPor })
      .expect(200);
    expect(body.fechas).toEqual(
      historialAlex.map((s) => s.fecha.toISOString()),
    );
    if (agruparPor !== 'ninguno')
      expect(
        body.agrupacion.reduce(
          (total: number, g: { cantidad: number }) => total + g.cantidad,
          0,
        ),
      ).toBe(50);
  }
});
it.each([
  ['Alex', 'ninguno', 0],
  ['Alex', 'semana', 5],
  ['Alex', 'mes', 1],
  ['Lucas', 'ninguno', 0],
  ['Lucas', 'semana', 5],
  ['Lucas', 'mes', 1],
] as const)(
  '[SEG-ASIST-05] muestra el período vacío de %s en modo %s',
  async (nombre, agruparPor, cantidad) => {
    const alumno = datos.actores[nombre];
    const get = await cliente(alumno.usuario);
    const { body } = await get(rutas(alumno.id)[0])
      .query({ fechaDesde: '2026-09-01', fechaHasta: '2026-09-30', agruparPor })
      .expect(200);
    expect(body.fechas).toEqual([]);
    expect(
      (body.agrupacion ?? []).map(
        (grupo: { cantidad: number }) => grupo.cantidad,
      ),
    ).toEqual(Array(cantidad).fill(0));
  },
);
it.each([
  [
    'Press de banca',
    { fecha: historialAlex[34].fecha.toISOString(), peso: 100, cantidad: 8 },
  ],
  [
    'Dominadas',
    { fecha: historialAlex[27].fecha.toISOString(), peso: null, cantidad: 15 },
  ],
] as const)(
  '[SEG-REC-01] recupera el récord histórico de Alex para %s',
  async (ejercicio, record) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    await get(rutas(Alex.id, datos.ejercicios[ejercicio].id)[1]).expect(200, {
      record,
    });
  },
);
it.each([
  ['Pedro', 'Press de banca'],
  ['Lucas', 'Press de banca'],
  ['Alex', 'Press militar'],
  ['Pedro', 'Dominadas'],
] as const)(
  '[SEG-REC-02] informa récord vacío para %s en %s',
  async (nombre, ejercicio) => {
    const alumno = datos.actores[nombre];
    const get = await cliente(alumno.usuario);
    await get(rutas(alumno.id, datos.ejercicios[ejercicio].id)[1]).expect(200, {
      record: null,
    });
  },
);
it.each([
  ['Pedro', 'Press de banca', '2026-06-11', '2026-12-11'],
  ['Lucas', 'Press de banca', '2026-06-11', '2026-12-11'],
  ['Alex', 'Press militar', '2026-06-11', '2026-12-11'],
  ['Alex', 'Press de banca', '2026-09-01', '2026-09-30'],
  ['Alex', 'Press de banca', '2026-07-13', '2026-07-19'],
  ['Alex', 'Dominadas', '2026-12-01', '2026-12-07'],
] as const)(
  '[SEG-EVO-06] informa ausencia de marcas de %s en %s del %s al %s',
  async (nombre, ejercicio, fechaDesde, fechaHasta) => {
    const alumno = datos.actores[nombre];
    const get = await cliente(alumno.usuario);
    for (const agruparPor of ['ninguno', 'semana', 'mes'])
      await get(rutas(alumno.id, datos.ejercicios[ejercicio].id)[2])
        .query({ fechaDesde, fechaHasta, agruparPor })
        .expect(200, { series: [], primera: null, ultima: null });
  },
);
it('[SEG-COM-07] actualiza las consultas al finalizar', async () => {
  const { Alex } = datos.actores;
  const get = await cliente(Alex.usuario);
  const id = datos.ejercicios['Press de banca'].id;
  const [a, r, e] = rutas(Alex.id);
  const nueva = { fecha: new Date().toISOString(), peso: 120, cantidad: 8 };
  for (const finalizado of [false, true]) {
    if (finalizado)
      await request(app.getHttpServer())
        .post('/api/entrenamientos')
        .set('Cookie', await cookie(Alex.usuario))
        .send({
          ejercicios: [
            { ejercicioId: id, series: [{ peso: 120, cantidad: 8 }] },
          ],
        })
        .expect(201);
    expect((await get(a).query(rango).expect(200)).body.fechas).toHaveLength(
      finalizado ? 51 : 50,
    );
    await get(r).expect(200, {
      record: finalizado
        ? nueva
        : {
            fecha: historialAlex[34].fecha.toISOString(),
            peso: 100,
            cantidad: 8,
          },
    });
    for (const [agruparPor, n] of [
      ['ninguno', 45],
      ['semana', 21],
      ['mes', 6],
    ] as const) {
      const { body } = await get(e)
        .query({ ...rango, agruparPor })
        .expect(200);
      expect(body.series).toHaveLength(
        n + Number(finalizado && agruparPor === 'ninguno'),
      );
      expect(body.primera).toEqual({
        fecha: historialAlex[0].fecha.toISOString(),
        peso: 60,
        cantidad: 6,
      });
      expect(body.ultima).toEqual(
        finalizado
          ? nueva
          : {
              fecha: historialAlex[49].fecha.toISOString(),
              peso: 90,
              cantidad: 9,
            },
      );
      if (agruparPor !== 'ninguno') {
        const asistencia = await get(a)
          .query({ ...rango, agruparPor })
          .expect(200);
        expect(asistencia.body.agrupacion.at(-1).cantidad).toBe(
          (agruparPor === 'semana' ? 3 : 7) + Number(finalizado),
        );
      }
    }
  }
});

it.each([
  [
    'SEG-EVO-02',
    'ninguno',
    [
      [7, 57.5, 12],
      [8, 62.5, 8],
    ],
  ],
  ['SEG-EVO-03', 'semana', [[8, 62.5, 8]]],
  [
    'SEG-EVO-04',
    'mes',
    [
      [7, 57.5, 12],
      [8, 62.5, 8],
    ],
  ],
] as const)(
  '[%s] obtiene las marcas en el cambio de mes con agrupamiento %s',
  async (_caso, agruparPor, marcas) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    const { body } = await get(rutas(Alex.id)[2])
      .query({ fechaDesde: '2026-06-30', fechaHasta: '2026-07-01', agruparPor })
      .expect(200);
    expect(body.series).toMatchObject(
      marcas.map(([id, peso, cantidad]) => ({
        fecha: historialAlex[id - 1].fecha.toISOString(),
        peso,
        cantidad,
      })),
    );
  },
);
it.each(['ninguno', 'semana', 'mes'])(
  '[SEG-EVO-05] [RN-42] conserva la primera y última sesión del día en modo %s',
  async (agruparPor) => {
    const { Alex } = datos.actores;
    const get = await cliente(Alex.usuario);
    const { body } = await get(rutas(Alex.id)[2])
      .query({ fechaDesde: '2026-12-11', fechaHasta: '2026-12-11', agruparPor })
      .expect(200);
    expect(body.primera).toEqual({
      fecha: historialAlex[48].fecha.toISOString(),
      peso: 95,
      cantidad: 5,
    });
    expect(body.ultima).toEqual({
      fecha: historialAlex[49].fecha.toISOString(),
      peso: 90,
      cantidad: 9,
    });
  },
);

it('permite consultar los datos manuales del seed por los tres endpoints', async () => {
  await vaciarTablas(entorno.orm);
  vi.stubEnv('ADMIN_INICIAL_EMAIL', 'admin-seguimiento@example.test');
  vi.stubEnv('ADMIN_INICIAL_PASSWORD', 'seguimiento-pruebas');
  await RequestContext.create(entorno.orm.em, async () => {
    for (const nombre of [
      'catalogo-identidad',
      'usuario-inicial',
      'catalogo',
      'seguimiento',
    ])
      await runSeed(nombre, app);
  });
  const db = entorno.orm.em.getConnection();
  const [alex] = await db.execute<{ id: number; usuario_id: number }[]>(
    "select id, usuario_id from alumno where nombre='Alex'",
  );
  const [press] = await db.execute<{ id: number }[]>(
    "select id from ejercicio where nombre='Press de banca con barra'",
  );
  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: 'alex@seguimiento.example.test', password: '99202001' })
    .expect(200);
  const [asistencias, record, evolucion] = rutas(alex.id, press.id);
  const get = (ruta: string) =>
    request(app.getHttpServer())
      .get('/api/seguimiento/' + ruta)
      .set('Cookie', login.headers['set-cookie']);
  await get(asistencias)
    .query(rango)
    .expect(200, { fechas: historialAlex.map((s) => s.fecha.toISOString()) });
  await get(record).expect(200, {
    record: {
      fecha: historialAlex[34].fecha.toISOString(),
      peso: 100,
      cantidad: 8,
    },
  });
  const { body } = await get(evolucion).query(rango).expect(200);
  expect(body.series).toHaveLength(45);
  expect(body.primera.fecha).toBe(historialAlex[0].fecha.toISOString());
  expect(body.ultima.fecha).toBe(historialAlex[49].fecha.toISOString());
}, 30000);
