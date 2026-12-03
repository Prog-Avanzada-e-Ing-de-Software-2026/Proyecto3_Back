import { Test } from '@nestjs/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from '../../../alumnos/application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { FindEjercicioByIdUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicio-by-id.use-case.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { EjercicioRealizado } from '../../domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../domain/entities/entrenamiento.entity.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { Serie } from '../../domain/value-objects/serie.vo.js';
import { FindUltimaCargaUseCase } from './find-ultima-carga.use-case.js';

const alumno = Object.assign(new Alumno(), { id: 14 });
const ejercicio = Object.assign(new Ejercicio(), { id: 31 });

beforeAll(initOrmMetadata);

async function preparar(
  disponible: Ejercicio | null,
  ultimaEjecucion: EjercicioRealizado | null,
) {
  const buscarCarga = vi
    .fn<IEntrenamientoRepository['findUltimoEjercicioRealizado']>()
    .mockResolvedValue(ultimaEjecucion);
  const modulo = await Test.createTestingModule({
    providers: [
      FindUltimaCargaUseCase,
      {
        provide: FindAlumnoActivoByUsuarioIdUseCase,
        useValue: { execute: vi.fn().mockResolvedValue(alumno) },
      },
      {
        provide: FindEjercicioByIdUseCase,
        useValue: { execute: vi.fn().mockResolvedValue(disponible) },
      },
      {
        provide: ENTRENAMIENTO_REPOSITORY,
        useValue: { findUltimoEjercicioRealizado: buscarCarga },
      },
    ],
  }).compile();
  return { caso: modulo.get(FindUltimaCargaUseCase), buscarCarga };
}

describe('Consultar la última carga de un ejercicio', () => {
  it('[ENTR-ULTCARG-2] consulta por alumno y ejercicio y devuelve todas las series de la ejecución', async () => {
    const fecha = new Date('2026-07-02T18:00:00-03:00');
    const series = [
      { cantidad: 5, peso: 27.5 },
      { cantidad: 8, peso: 0 },
      { cantidad: 6, peso: null },
    ];
    const realizado = Object.assign(new EjercicioRealizado(), {
      ejercicio,
      entrenamiento: Object.assign(new Entrenamiento(), { fecha }),
    });
    realizado.series.add(
      series.map((serie) =>
        Object.assign(new Serie(), serie, { ejercicioRealizado: realizado }),
      ),
    );
    const { caso, buscarCarga } = await preparar(ejercicio, realizado);

    await expect(caso.execute(ejercicio.id, 2)).resolves.toEqual({
      ultimaCarga: { fecha, series },
    });
    expect(buscarCarga).toHaveBeenCalledExactlyOnceWith(
      alumno.id,
      ejercicio.id,
    );
  });

  it('[ENTR-ULTCARG-3] devuelve última carga vacía para un ejercicio vigente sin ejecución', async () => {
    const { caso } = await preparar(ejercicio, null);

    await expect(caso.execute(ejercicio.id, 2)).resolves.toEqual({
      ultimaCarga: null,
    });
  });

  it('[ENTR-ULTCARG-4] informa que el ejercicio no está disponible sin buscar cargas', async () => {
    const { caso, buscarCarga } = await preparar(null, null);

    await expect(caso.execute(9999, 2)).rejects.toMatchObject({
      categoria: 'no_encontrado',
      codigo: 'EJERCICIO_NO_ENCONTRADO',
    });
    expect(buscarCarga).not.toHaveBeenCalled();
  });
});
