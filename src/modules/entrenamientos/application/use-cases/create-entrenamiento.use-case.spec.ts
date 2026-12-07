import { Test } from '@nestjs/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from '../../../alumnos/application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { FindEjerciciosByIdsUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicios-by-ids.use-case.js';
import { Ejercicio } from '../../../catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { FindPlanVigenteByAlumnoIdUseCase } from '../../../planes/application/use-cases/find-plan-vigente-by-alumno-id.use-case.js';
import { Plan } from '../../../planes/domain/entities/plan.entity.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { CreateEntrenamientoUseCase } from './create-entrenamiento.use-case.js';

const alumno = Object.assign(new Alumno(), { id: 12, activo: true });
const ejercicio = Object.assign(new Ejercicio(), { id: 42 });
const otroEjercicio = Object.assign(new Ejercicio(), { id: 43 });
const planVigente = Object.assign(new Plan(), {
  id: 23,
  alumno,
  numeroPlan: 2,
  fechaDesde: '2026-12-01',
  fechaHasta: '2026-12-28',
});

beforeAll(initOrmMetadata);
afterEach(() => vi.useRealTimers());

async function preparar(catalogo: Ejercicio[]) {
  const findAlumno = vi.fn().mockResolvedValue(alumno);
  const findPlan = vi.fn().mockResolvedValue(planVigente);
  const findEjercicios = vi.fn().mockResolvedValue(catalogo);
  const save = vi.fn<IEntrenamientoRepository['saveEntrenamiento']>(
    async (entrenamiento) => {
      entrenamiento.id = 88;
    },
  );
  const modulo = await Test.createTestingModule({
    providers: [
      CreateEntrenamientoUseCase,
      {
        provide: FindAlumnoActivoByUsuarioIdUseCase,
        useValue: { execute: findAlumno },
      },
      {
        provide: FindPlanVigenteByAlumnoIdUseCase,
        useValue: { execute: findPlan },
      },
      {
        provide: FindEjerciciosByIdsUseCase,
        useValue: { execute: findEjercicios },
      },
      {
        provide: ENTRENAMIENTO_REPOSITORY,
        useValue: { saveEntrenamiento: save },
      },
    ],
  }).compile();
  return {
    caso: modulo.get(CreateEntrenamientoUseCase),
    findAlumno,
    findPlan,
    findEjercicios,
    save,
  };
}

describe('CreateEntrenamientoUseCase', () => {
  it.each([
    ['2026-12-03T02:59:59.000Z', '2026-12-02'],
    ['2026-12-03T03:00:00.000Z', '2026-12-03'],
  ])(
    '[ENTR-REG-03] [RN-16] [RN-18] guarda el instante %s y busca el plan para el día argentino %s',
    async (iso, dia) => {
      const fecha = new Date(iso);
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(fecha);
      const { caso, findAlumno, findPlan, findEjercicios, save } =
        await preparar([otroEjercicio, ejercicio]);
      findPlan.mockImplementationOnce(async () => {
        vi.setSystemTime(new Date('2026-12-07T03:00:00.000Z'));
        return planVigente;
      });
      const ejercicios = [
        {
          ejercicioId: ejercicio.id,
          series: [{ cantidad: 10 }, { cantidad: 8, peso: 0 }],
        },
        {
          ejercicioId: otroEjercicio.id,
          series: [{ cantidad: 6, peso: 12.5 }],
        },
      ];

      await expect(caso.execute({ ejercicios }, 30)).resolves.toEqual({
        id: 88,
        fecha,
        plan: { id: 23, numeroPlan: 2 },
      });

      expect(findAlumno).toHaveBeenCalledWith(30);
      expect(findPlan).toHaveBeenCalledWith(12, dia);
      expect(findEjercicios).toHaveBeenCalledExactlyOnceWith([42, 43]);
      expect(save).toHaveBeenCalledTimes(1);
      const [[guardado]] = save.mock.calls;
      expect(guardado).toMatchObject({
        plan: planVigente,
        createdAt: fecha,
        createdById: 30,
      });
      for (const realizado of guardado.ejerciciosRealizados) {
        expect(realizado).toMatchObject({ createdAt: fecha, createdById: 30 });
        for (const serie of realizado.series) {
          expect(serie).toMatchObject({ createdAt: fecha, createdById: 30 });
        }
      }
    },
  );

  it('[RN-16] rechaza un identificador ausente del lote sin guardar el agregado', async () => {
    const { caso, findEjercicios, save } = await preparar([ejercicio]);
    const ejercicios = [
      { ejercicioId: 42, series: [{ cantidad: 1 }] },
      { ejercicioId: 43, series: [{ cantidad: 1 }] },
    ];

    await expect(caso.execute({ ejercicios }, 30)).rejects.toMatchObject({
      codigo: 'EJERCICIO_NO_ENCONTRADO',
    });
    expect(findEjercicios).toHaveBeenCalledExactlyOnceWith([42, 43]);
    expect(save).not.toHaveBeenCalled();
  });
});
