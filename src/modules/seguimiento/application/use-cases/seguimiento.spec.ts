import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { FindEjercicioByIdUseCase } from '../../../catalogo/ejercicios/application/use-cases/find-ejercicio-by-id.use-case.js';
import { ListFechasEntrenamientosUseCase } from '../../../entrenamientos/application/use-cases/list-fechas-entrenamientos.use-case.js';
import { ListSeriesEjercicioUseCase } from '../../../entrenamientos/application/use-cases/list-series-ejercicio.use-case.js';
import { ListAsistenciasUseCase } from './list-asistencias.use-case.js';
import { FindRecordUseCase } from './find-record.use-case.js';
import { GetEvolucionUseCase } from './get-evolucion.use-case.js';
import { AuthorizeSeguimientoService } from '../services/authorize-seguimiento.service.js';

it('[HU 11–13, RN-35] comprueba titularidad antes de buscar el ejercicio o los entrenamientos', async () => {
  const actor = { tipo: 'alumno', id: 1 };
  const puedeSerConsultadoPor = vi.fn(() => false);
  const lectura = vi.fn();
  const modulo = await Test.createTestingModule({
    providers: [
      ListAsistenciasUseCase,
      FindRecordUseCase,
      GetEvolucionUseCase,
      AuthorizeSeguimientoService,
      {
        provide: ResolveActorPerfilHelper,
        useValue: { resolve: async () => actor },
      },
      {
        provide: FindAlumnoByIdIncluyendoBajaUseCase,
        useValue: { execute: async () => ({ puedeSerConsultadoPor }) },
      },
      ...[
        FindEjercicioByIdUseCase,
        ListFechasEntrenamientosUseCase,
        ListSeriesEjercicioUseCase,
      ].map((provide) => ({ provide, useValue: { execute: lectura } })),
    ],
  }).compile();
  const query = { alumnoId: 2, ejercicioId: 3, agruparPor: 'ninguno' as const };
  for (const caso of [
    modulo.get(ListAsistenciasUseCase),
    modulo.get(FindRecordUseCase),
    modulo.get(GetEvolucionUseCase),
  ]) {
    await expect(caso.execute(query, 10)).rejects.toMatchObject({
      categoria: 'prohibido',
    });
    expect(puedeSerConsultadoPor).toHaveBeenCalledWith(actor);
    puedeSerConsultadoPor.mockClear();
  }
  expect(lectura).not.toHaveBeenCalled();
  await modulo.close();
});
