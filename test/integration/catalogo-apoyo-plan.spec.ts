import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { FindEjerciciosByIdsUseCase } from '../../src/modules/catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { MikroOrmEjerciciosRepository } from '../../src/modules/catalogo/ejercicios/infrastructure/repositories/mikro-orm-ejercicios.repository.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { FindObjetivoPlanByIdUseCase } from '../../src/modules/catalogo/objetivos-plan/application/use-cases/find-objetivo-plan-by-id.use-case.js';
import { ListObjetivosPlanUseCase } from '../../src/modules/catalogo/objetivos-plan/application/use-cases/list-objetivos-plan.use-case.js';
import { MikroOrmObjetivosPlanRepository } from '../../src/modules/catalogo/objetivos-plan/infrastructure/repositories/mikro-orm-objetivos-plan.repository.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import {
  cerrarPostgres,
  iniciarPostgres,
  vaciarTablas,
} from '../support/postgres.js';
import type { EntornoPostgres } from '../support/postgres.js';

const alta = new Date('2026-01-01T10:00:00Z');

let entorno: EntornoPostgres;

interface Semilla {
  objetivoId: number;
  objetivoEliminadoId: number;
  ejercicioId: number;
  ejercicioEliminadoId: number;
}

async function seed(): Promise<Semilla> {
  const em = entorno.orm.em.fork();
  const rol = Object.assign(Rol.crear({ nombre: 'Sistema' }), {
    createdAt: alta,
  });
  const actor = Object.assign(
    Usuario.crear({
      email: 'sistema@gym.test',
      passwordHash: 'hash',
      rol,
    }),
    { createdAt: alta },
  );
  em.persist([rol, actor]);
  await em.flush();
  const actorId = actor.id;

  const crearObjetivo = (
    nombre: string,
    descripcion: string | null,
    eliminado = false,
  ) => {
    const objetivo = Object.assign(new ObjetivoPlan(), {
      nombre,
      descripcion,
      createdAt: alta,
    });
    if (eliminado) {
      objetivo.deletedAt = alta;
      objetivo.deletedById = actorId;
    }
    return objetivo;
  };
  const fuerza = crearObjetivo('Fuerza', null);
  const hipertrofia = crearObjetivo('Hipertrofia', 'Volumen');
  const perdida = crearObjetivo('Pérdida', null, true);

  const categoria = Object.assign(new CategoriaEjercicio(), {
    nombre: 'General',
    createdAt: alta,
  });
  const unidad = Object.assign(new Unidad(), {
    nombre: 'Repeticiones',
    createdAt: alta,
  });
  const crearEjercicio = (nombre: string, eliminado = false) => {
    const ejercicio = Object.assign(new Ejercicio(), {
      nombre,
      categoria,
      unidad,
      createdAt: alta,
    });
    if (eliminado) {
      ejercicio.deletedAt = alta;
      ejercicio.deletedById = actorId;
    }
    return ejercicio;
  };
  const sentadilla = crearEjercicio('Sentadilla');
  const borrado = crearEjercicio('Ejercicio borrado', true);

  em.persist([fuerza, hipertrofia, perdida, categoria, unidad, sentadilla, borrado]);
  await em.flush();

  return {
    objetivoId: fuerza.id,
    objetivoEliminadoId: perdida.id,
    ejercicioId: sentadilla.id,
    ejercicioEliminadoId: borrado.id,
  };
}

function objetivos() {
  const em = entorno.orm.em.fork();
  const repositorio = new MikroOrmObjetivosPlanRepository(
    em.getRepository(ObjetivoPlan),
  );
  return {
    find: new FindObjetivoPlanByIdUseCase(repositorio),
    list: new ListObjetivosPlanUseCase(repositorio),
  };
}

function ejercicios() {
  const em = entorno.orm.em.fork();
  const repositorio = new MikroOrmEjerciciosRepository(
    em.getRepository(Ejercicio),
  );
  return new FindEjerciciosByIdsUseCase(repositorio);
}

beforeAll(async () => {
  entorno = await iniciarPostgres();
  await entorno.orm.migrator.up();
}, 180_000);

beforeEach(async () => {
  await vaciarTablas(entorno.orm);
});

afterAll(async () => {
  if (entorno) await cerrarPostgres(entorno);
});

describe('lecturas de catálogo de apoyo al alta de plan', () => {
  it('lista solo objetivos vigentes con orden estable y paginación', async () => {
    const semilla = await seed();
    const { list } = objetivos();

    const primera = await list.execute({ page: 1, limit: 1 });
    const segunda = await list.execute({ page: 2, limit: 1 });

    expect(primera.items.map((item) => item.nombre)).toEqual(['Fuerza']);
    expect(primera.totalPages).toBe(2);
    expect(segunda.items.map((item) => item.nombre)).toEqual(['Hipertrofia']);
    expect(
      primera.items.some((item) => item.id === semilla.objetivoEliminadoId),
    ).toBe(false);
  });

  it('devuelve el objetivo vigente y null para uno dado de baja', async () => {
    const semilla = await seed();
    const { find } = objetivos();

    expect(await find.execute(semilla.objetivoId)).toMatchObject({
      nombre: 'Fuerza',
    });
    expect(await find.execute(semilla.objetivoEliminadoId)).toBeNull();
    expect(await find.execute(999_999)).toBeNull();
  });

  it('resuelve solo ejercicios vigentes del conjunto pedido', async () => {
    const semilla = await seed();
    const find = ejercicios();

    const vigentes = await find.execute([
      semilla.ejercicioId,
      semilla.ejercicioEliminadoId,
      999_999,
    ]);

    expect(vigentes.map((ejercicio) => ejercicio.id)).toEqual([
      semilla.ejercicioId,
    ]);
    expect(await find.execute([])).toEqual([]);
  });
});
