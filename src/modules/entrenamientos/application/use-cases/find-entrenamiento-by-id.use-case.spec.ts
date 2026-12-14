import { Test } from '@nestjs/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import {
  OBJECT_STORAGE,
  type IObjectStorage,
} from '../../../../common/application/storage/object-storage.interface.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { CategoriaEjercicio } from '../../../catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { Plan } from '../../../planes/domain/entities/plan.entity.js';
import { EjercicioRealizado } from '../../domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../domain/entities/entrenamiento.entity.js';
import { ENTRENAMIENTO_REPOSITORY } from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { ConsultaEntrenamientosValidator } from '../../domain/services/consulta-entrenamientos.validator.js';
import { Serie } from '../../domain/value-objects/serie.vo.js';
import { FindEntrenamientoByIdUseCase } from './find-entrenamiento-by-id.use-case.js';

const fecha = new Date('2026-04-02T10:00:00Z');
const claveFoto = 'ejercicios/sentadilla.png';
const urlFoto = 'https://storage.example.test/sentadilla.png';
const series = [
  { cantidad: 8, peso: 22.5 },
  { cantidad: 10, peso: 0 },
  { cantidad: 12, peso: null },
];
const seriesFondos = [{ cantidad: 8, peso: null }];

beforeAll(initOrmMetadata);

function detalle(foto: string | null) {
  const entrenamiento = Object.assign(new Entrenamiento(), {
    id: 5,
    fecha,
    comentario: 'Sesión completa',
    alumno: Object.assign(new Alumno(), { id: 3 }),
    plan: Object.assign(new Plan(), { id: 7, numeroPlan: 2 }),
  });
  const categoria = Object.assign(new CategoriaEjercicio(), {
    nombre: 'Fuerza',
  });
  for (const item of [
    { nombre: 'Sentadilla', foto, series },
    { nombre: 'Fondos', foto: null, series: seriesFondos },
  ]) {
    const realizado = Object.assign(new EjercicioRealizado(), {
      entrenamiento,
      ejercicio: Object.assign(new Ejercicio(), {
        nombre: item.nombre,
        foto: item.foto,
        categoria,
      }),
    });
    realizado.series.add(
      item.series.map((serie) =>
        Object.assign(new Serie(), serie, { ejercicioRealizado: realizado }),
      ),
    );
    entrenamiento.ejerciciosRealizados.add(realizado);
  }
  return entrenamiento;
}

async function preparar(entrenamiento: Entrenamiento | null, alumnoId = 3) {
  const getReadUrl = vi
    .fn<IObjectStorage['getReadUrl']>()
    .mockResolvedValue(urlFoto);
  const modulo = await Test.createTestingModule({
    providers: [
      FindEntrenamientoByIdUseCase,
      ConsultaEntrenamientosValidator,
      ResolveFotoUrl,
      { provide: OBJECT_STORAGE, useValue: { getReadUrl } },
      {
        provide: ResolveActorPerfilHelper,
        useValue: {
          resolve: vi.fn().mockResolvedValue({ tipo: 'alumno', id: alumnoId }),
        },
      },
      {
        provide: ENTRENAMIENTO_REPOSITORY,
        useValue: { findDetalle: vi.fn().mockResolvedValue(entrenamiento) },
      },
    ],
  }).compile();
  return { caso: modulo.get(FindEntrenamientoByIdUseCase), getReadUrl };
}

describe('Consultar el detalle de un entrenamiento', () => {
  it('[ENTR-HIST-03] omite la firma de foto cuando se rechaza el acceso ajeno', async () => {
    const { caso, getReadUrl } = await preparar(detalle(claveFoto), 99);

    await expect(caso.execute(5, 10)).rejects.toMatchObject({
      codigo: 'ENTRENAMIENTO_AJENO',
    });
    expect(getReadUrl).not.toHaveBeenCalled();
  });

  it.each([
    { variante: 'con foto', foto: claveFoto, url: urlFoto },
    { variante: 'sin foto', foto: null, url: null },
  ])(
    '[ENTR-HIST-08] conserva las series y resuelve la foto $variante',
    async ({ foto, url }) => {
      const { caso, getReadUrl } = await preparar(detalle(foto));

      await expect(caso.execute(5, 10)).resolves.toEqual({
        id: 5,
        fecha,
        comentario: 'Sesión completa',
        plan: { id: 7, numeroPlan: 2 },
        ejercicios: [
          { nombre: 'Sentadilla', categoria: 'Fuerza', foto: url, series },
          {
            nombre: 'Fondos',
            categoria: 'Fuerza',
            foto: null,
            series: seriesFondos,
          },
        ],
      });
      expect(getReadUrl.mock.calls).toEqual(foto ? [[foto, 3600]] : []);
    },
  );

  it('[ENTR-HIST-09] informa que el entrenamiento no existe', async () => {
    const { caso, getReadUrl } = await preparar(null);

    await expect(caso.execute(9999, 10)).rejects.toMatchObject({
      categoria: 'no_encontrado',
      codigo: 'ENTRENAMIENTO_NO_ENCONTRADO',
    });
    expect(getReadUrl).not.toHaveBeenCalled();
  });
});
