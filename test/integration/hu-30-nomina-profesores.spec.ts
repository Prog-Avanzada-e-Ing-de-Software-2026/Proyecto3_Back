import { describe, expect, it } from 'vitest';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { ALTA, cookieDe } from '../support/baja-escenarios.js';
import {
  crearFixturesProfesores,
  usarAplicacionProfesores,
} from '../support/profesores-escenarios.js';

describe('HU 30 — Consultar nómina de profesores', () => {
  const { cliente, lector } = usarAplicacionProfesores();
  const nomina = () => cliente().get('/api/profesores');

  function preparar() {
    const em = lector();
    const fixtures = crearFixturesProfesores(
      em,
      NOMBRES_PERMISO.PROFESOR_CONSULTAR,
    );
    return { em, ...fixtures };
  }

  async function cuatroProfesores() {
    const escenario = preparar();
    const { em, admin, profesor } = escenario;
    profesor('Juan Pérez', '30123456');
    profesor('Carlos Gómez', '30123457');
    const maria = profesor('María Pérez', '30123458');
    const ana = profesor('Ana López', '30123459');
    await em.flush();
    for (const perfil of [maria, ana]) {
      perfil.darDeBaja();
      Object.assign(perfil, { deletedAt: ALTA, deletedById: admin.id });
      Object.assign(perfil.usuario, { deletedAt: ALTA, deletedById: admin.id });
    }
    await em.flush();
    return escenario;
  }

  it('[PROF-NOM-01] [HU-30] muestra los datos y cuenta solo los alumnos activos asignados', async () => {
    const { em, admin, profesor, alumno } = preparar();
    const juan = profesor('Juan Pérez', '30123456');
    const maria = profesor('María López', '30123457');
    maria.fechaIngreso = new Date('2025-06-10T12:00:00.000Z');
    alumno('Ana López', '40123456', juan);
    alumno('Pedro Díaz', '40123457', juan);
    const sofia = alumno('Sofía Ríos', '40123458', juan);
    await em.flush();
    sofia.darDeBaja();
    maria.darDeBaja();
    for (const entidad of [sofia, sofia.usuario, maria, maria.usuario]) {
      Object.assign(entidad, { deletedAt: ALTA, deletedById: admin.id });
    }
    await em.flush();

    const respuesta = await nomina()
      .set('Cookie', await cookieDe(admin))
      .expect(200);
    expect(respuesta.body.items).toEqual([
      {
        id: juan.id,
        nombre: 'Juan Pérez',
        numeroDocumento: '30123456',
        numeroTelefono: '3534123456',
        fechaNacimiento: '1985-03-15',
        fechaIngreso: ALTA.toISOString(),
        email: juan.usuario.email,
        estado: 'activo',
        cantidadAlumnos: 2,
      },
      {
        id: maria.id,
        nombre: 'María López',
        numeroDocumento: '30123457',
        numeroTelefono: '3534123456',
        fechaNacimiento: '1985-03-15',
        fechaIngreso: '2025-06-10T12:00:00.000Z',
        email: maria.usuario.email,
        estado: 'baja',
        cantidadAlumnos: 0,
      },
    ]);
  });

  it.each([
    ['activos', { estado: 'activo' }, ['Carlos Gómez', 'Juan Pérez']],
    ['dados de baja', { estado: 'baja' }, ['Ana López', 'María Pérez']],
    ['apellido', { nombre: 'Pérez' }, ['Juan Pérez', 'María Pérez']],
    ['nombre', { nombre: 'Juan' }, ['Juan Pérez']],
    ['coincidencia parcial', { nombre: 'rez' }, ['Juan Pérez', 'María Pérez']],
    ['mayúsculas', { nombre: 'PÉREZ' }, ['Juan Pérez', 'María Pérez']],
    ['sin tilde', { nombre: 'perez' }, ['Juan Pérez', 'María Pérez']],
    [
      'apellido y activo',
      { nombre: 'Pérez', estado: 'activo' },
      ['Juan Pérez'],
    ],
    ['apellido y baja', { nombre: 'Pérez', estado: 'baja' }, ['María Pérez']],
    [
      'nombre incompatible con estado',
      { nombre: 'Carlos', estado: 'baja' },
      [],
    ],
    ['nombre inexistente', { nombre: 'Roberto' }, []],
    [
      'sin filtros',
      {},
      ['Ana López', 'Carlos Gómez', 'Juan Pérez', 'María Pérez'],
    ],
  ] as const)(
    '[PROF-NOM-02] [HU-30] filtra por %s',
    async (_caso, filtro, nombres) => {
      const { admin } = await cuatroProfesores();
      const respuesta = await nomina()
        .set('Cookie', await cookieDe(admin))
        .query(filtro)
        .expect(200);
      expect(respuesta.body.items).toEqual(
        nombres.map((nombre) => expect.objectContaining({ nombre })),
      );
    },
  );

  it.each([false, true])(
    '[PROF-NOM-04] [HU-30] devuelve una página vacía (hay profesores: %s)',
    async (hayProfesores) => {
      const { em, admin, profesor } = preparar();
      if (hayProfesores) profesor('Juan Pérez', '30123456');
      await em.flush();

      const respuesta = await nomina()
        .set('Cookie', await cookieDe(admin))
        .query(hayProfesores ? { nombre: 'Roberto' } : {})
        .expect(200);
      expect(respuesta.body).toEqual({
        items: [],
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    },
  );

  it.each([
    [undefined, [10, 10, 3]],
    [5, [5, 5, 5, 5, 3]],
    [20, [20, 3]],
    [50, [23]],
  ] as const)(
    '[PROF-NOM-05] [HU-30] mantiene el orden al recorrer páginas de tamaño %s',
    async (limit, tamanos) => {
      const { em, admin, profesor } = preparar();
      const perfiles = Array.from({ length: 23 }, (_, indice) => {
        const numero = String(23 - indice).padStart(2, '0');
        return profesor(`Profesor ${numero}`, `301234${numero}`);
      });
      await em.flush();
      const acceso = await cookieDe(admin);
      const ids: number[] = [];

      for (const [indice, tamano] of tamanos.entries()) {
        const page = indice + 1;
        const respuesta = await nomina()
          .set('Cookie', acceso)
          .query(limit === undefined ? { page } : { page, limit })
          .expect(200);
        expect(respuesta.body).toMatchObject({
          page,
          limit: limit ?? 10,
          totalPages: tamanos.length,
        });
        expect(respuesta.body.items).toHaveLength(tamano);
        ids.push(
          ...respuesta.body.items.map((item: { id: number }) => item.id),
        );
      }
      expect(ids).toEqual(perfiles.toReversed().map(({ id }) => id));
    },
  );

  it.each([401, 403])(
    '[PROF-NOM-06] [HU-30] restringe el acceso a la nómina (%s)',
    async (estado) => {
      const { em, profesor } = preparar();
      const juan = profesor('Juan Pérez', '30123456');
      await em.flush();
      const solicitud = nomina();
      if (estado === 403) solicitud.set('Cookie', await cookieDe(juan.usuario));

      const respuesta = await solicitud.expect(estado);
      expect(respuesta.body).not.toHaveProperty('items');
      expect(respuesta.text).not.toContain(juan.usuario.email);
      if (estado === 403) expect(respuesta.body.code).toBe('SIN_PERMISO');
    },
  );
});
