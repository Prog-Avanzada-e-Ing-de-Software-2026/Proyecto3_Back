import { describe, expect, it, vi } from 'vitest';
import { ResolveFotoUrl } from '../../../../../common/application/storage/resolve-foto-url.js';
import type { IObjectStorage } from '../../../../../common/application/storage/object-storage.interface.js';
import { CategoriaEjercicio } from '../../../categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Material } from '../../../materiales/domain/entities/material.entity.js';
import { Unidad } from '../../../unidades/domain/entities/unidad.entity.js';
import { Ejercicio } from '../../domain/entities/ejercicio.entity.js';
import type { IEjerciciosRepository } from '../../domain/interfaces/ejercicios.repository.interface.js';
import { ListEjerciciosUseCase } from './list-ejercicios.use-case.js';

const CLAVE_FOTO = 'ejercicios/extension.png';
const URL_FOTO = 'https://storage.example.test/extension.png';

function prepararConsulta(total: number) {
  // Los dos ejercicios comparten categoría y unidad. Solo uno trae los campos opcionales,
  // así la misma página permite comprobar ambos caminos del caso de uso.
  const categoria = Object.assign(new CategoriaEjercicio(), {
    nombre: 'Fuerza',
  });
  const unidad = Object.assign(new Unidad(), { nombre: 'Repeticiones' });
  const primero = Object.assign(new Ejercicio(), {
    id: 1,
    nombre: 'Extensión de piernas',
    categoria,
    unidad,
    material: Object.assign(new Material(), { nombre: 'Máquina' }),
    descripcion: 'Extender las piernas con control',
    foto: CLAVE_FOTO,
  });
  const segundo = Object.assign(new Ejercicio(), {
    id: 2,
    nombre: 'Sentadilla',
    categoria,
    unidad,
  });

  // El repositorio entrega las filas de la página y el total de toda la búsqueda.
  // Variar el total permite comprobar la paginación con solo dos ejercicios.
  const repositorio: IEjerciciosRepository = {
    findById: vi.fn(),
    findByIds: vi.fn(),
    findPage: vi.fn<IEjerciciosRepository['findPage']>().mockResolvedValue({
      items: [primero, segundo],
      total,
    }),
  };
  // El doble devuelve una URL conocida y registra las llamadas para comprobar
  // qué clave recibe el storage y cuántas veces se le pide firmarla.
  const getReadUrl = vi
    .fn<IObjectStorage['getReadUrl']>()
    .mockResolvedValue(URL_FOTO);
  const storage: IObjectStorage = {
    getReadUrl,
    upload: vi.fn(),
    delete: vi.fn(),
  };

  return {
    caso: new ListEjerciciosUseCase(repositorio, new ResolveFotoUrl(storage)),
    getReadUrl,
  };
}

describe('ListEjerciciosUseCase', () => {
  it('[CAT-EJERCICIO-01] Consultar los datos de ejercicios con y sin campos opcionales', async () => {
    const { caso } = prepararConsulta(2);

    const resultado = await caso.execute({ page: 1, limit: 10 });

    // Se compara cada ítem completo para detectar campos faltantes o referencias
    // anidadas. La salida debe contener los nombres y conservar los nulos.
    expect(resultado.items).toEqual([
      {
        id: 1,
        nombre: 'Extensión de piernas',
        categoria: 'Fuerza',
        material: 'Máquina',
        unidad: 'Repeticiones',
        descripcion: 'Extender las piernas con control',
        foto: URL_FOTO,
      },
      {
        id: 2,
        nombre: 'Sentadilla',
        categoria: 'Fuerza',
        material: null,
        unidad: 'Repeticiones',
        descripcion: null,
        foto: null,
      },
    ]);
  });

  it('[CAT-EJERCICIO-07] Resolver las fotos al construir el DTO de salida', async () => {
    // Cinco coincidencias, de a dos por página, distinguen el total filtrado
    // de la cantidad de filas que devolvió el repositorio para la página 2.
    const { caso, getReadUrl } = prepararConsulta(5);

    const resultado = await caso.execute({ page: 2, limit: 2 });

    // Solo el ejercicio con clave requiere una URL. La paginación se compone
    // usando el total filtrado y los parámetros originales de la consulta.
    expect(getReadUrl).toHaveBeenCalledExactlyOnceWith(CLAVE_FOTO, 3600);
    expect(resultado.items.map(({ foto }) => foto)).toEqual([URL_FOTO, null]);
    expect(resultado).toMatchObject({ page: 2, limit: 2, totalPages: 3 });
  });
});
