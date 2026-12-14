import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { ENTRENAMIENTO_REPOSITORY } from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { ConsultaEntrenamientosValidator } from '../../domain/services/consulta-entrenamientos.validator.js';
import { ListEntrenamientosUseCase } from './list-entrenamientos.use-case.js';

it('[ENTR-HIST-03] deniega el acceso ajeno antes de consultar el historial', async () => {
  const titular = Object.assign(new Alumno(), { id: 3 });
  const findHistorial = vi.fn();
  const modulo = await Test.createTestingModule({
    providers: [
      ListEntrenamientosUseCase,
      ConsultaEntrenamientosValidator,
      {
        provide: ResolveActorPerfilHelper,
        useValue: {
          resolve: vi.fn().mockResolvedValue({ tipo: 'alumno', id: 4 }),
        },
      },
      {
        provide: FindAlumnoByIdIncluyendoBajaUseCase,
        useValue: { execute: vi.fn().mockResolvedValue(titular) },
      },
      { provide: ENTRENAMIENTO_REPOSITORY, useValue: { findHistorial } },
    ],
  }).compile();
  const caso = modulo.get(ListEntrenamientosUseCase);

  await expect(
    caso.execute(titular.id, { page: 1, limit: 10 }, 10),
  ).rejects.toMatchObject({
    categoria: 'prohibido',
    codigo: 'ENTRENAMIENTO_AJENO',
  });
  expect(findHistorial).not.toHaveBeenCalled();
});
