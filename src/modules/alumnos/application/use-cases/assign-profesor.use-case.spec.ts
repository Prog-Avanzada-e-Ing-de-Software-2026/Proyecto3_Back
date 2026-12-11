import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { FindProfesorByIdIncluyendoBajaUseCase } from '../../../profesores/application/use-cases/find-profesor-by-id-incluyendo-baja.use-case.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../../profesores/domain/interfaces/profesor.repository.interface.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { AssignProfesorUseCase } from './assign-profesor.use-case.js';

beforeAll(initOrmMetadata);

const alta = new Date('2026-01-01T00:00:00Z');

function crearUsuario(email: string, id: number): Usuario {
  return Object.assign(
    Usuario.crear({
      email,
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Alumno' }),
    }),
    { id, createdAt: alta },
  );
}

function crearProfesor(id: number): Profesor {
  return Object.assign(
    Profesor.crear({
      nombre: `Profesor ${id}`,
      fechaNacimiento: '1985-05-04',
      numeroDocumento: `3011${id}`,
      numeroTelefono: '1144445555',
      fechaIngreso: alta,
      usuario: crearUsuario(`profesor-${id}@gym.test`, id + 500),
    }),
    { id, createdAt: alta },
  );
}

function crearAlumno(id: number, profesorAsignado: Profesor | null): Alumno {
  return Object.assign(
    Alumno.crear({
      nombre: 'Juan Perez',
      fechaNacimiento: '2000-03-15',
      numeroDocumento: '00123456',
      numeroTelefono: '1155556666',
      fechaIngreso: alta,
      usuario: crearUsuario('alumno-asignar@gym.test', 21),
      profesorAsignado,
    }),
    { id, createdAt: alta, createdById: 3 },
  );
}

function escenario(
  opciones: {
    alumno?: 'activo' | 'inactivo' | 'inexistente';
    profesor?: 'activo' | 'inexistente';
    resultado?: boolean;
    mismoProfesor?: boolean;
  } = {},
) {
  const anterior = crearProfesor(90);
  const destino = crearProfesor(99);
  const alumno =
    opciones.alumno === 'inexistente'
      ? null
      : crearAlumno(13, opciones.mismoProfesor ? destino : anterior);
  if (alumno !== null && opciones.alumno === 'inactivo') alumno.darDeBaja();

  const assignProfesor = vi.fn(
    async (
      _alumno: Alumno,
      _esperado: Parameters<IAlumnoRepository['assignProfesor']>[1],
    ) => opciones.resultado ?? true,
  );
  const alumnos: Pick<
    IAlumnoRepository,
    'findByIdIncluyendoBajaAisladoConProfesor' | 'assignProfesor'
  > = {
    findByIdIncluyendoBajaAisladoConProfesor: vi.fn(async () => alumno),
    assignProfesor,
  };
  const buscarProfesor = new FindProfesorByIdIncluyendoBajaUseCase({
    findByIdIncluyendoBaja: vi.fn(async () =>
      opciones.profesor === 'inexistente' ? null : destino,
    ),
  } as Pick<IProfesorRepository, 'findByIdIncluyendoBaja'>);

  return {
    caso: new AssignProfesorUseCase(alumnos, buscarProfesor),
    alumnos,
    assignProfesor,
    alumno,
    anterior,
    destino,
  };
}

describe('AssignProfesorUseCase', () => {
  it('[ALUM-ASIG-03] [HU-23] [RN-26] asigna el profesor de destino y audita la edición', async () => {
    const { caso, alumnos, assignProfesor, alumno, anterior, destino } =
      escenario();

    const resultado = await caso.execute(13, 99, 7);

    expect(resultado).toEqual({
      id: 13,
      mensaje: 'El profesor fue asignado correctamente.',
    });
    expect(
      alumnos.findByIdIncluyendoBajaAisladoConProfesor,
    ).toHaveBeenCalledExactlyOnceWith(13);
    expect(assignProfesor).toHaveBeenCalledTimes(1);

    const [preparado, esperado] = assignProfesor.mock.calls[0] as [
      Alumno,
      unknown,
    ];
    expect(preparado).toBe(alumno);
    expect(preparado.profesorAsignado).toBe(destino);
    expect(preparado.updatedById).toBe(7);
    expect(preparado.updatedAt).toBeInstanceOf(Date);
    expect(esperado).toEqual({
      alumno: { id: 13, activo: true, profesorAsignadoId: anterior.id },
      profesor: { id: 99, activo: true },
    });
  });

  it('[ALUM-ASIG-03] [HU-23] repite la misma asignación sin reescribir la auditoría', async () => {
    const { caso, alumnos, alumno, destino } = escenario({
      mismoProfesor: true,
    });

    await caso.execute(13, 99, 7);

    expect(alumno?.profesorAsignado).toBe(destino);
    expect(alumno?.updatedAt).toBeNull();
    expect(alumno?.updatedById).toBeNull();
    expect(alumnos.assignProfesor).toHaveBeenCalledTimes(1);
  });

  it('[ALUM-ASIG-04] [HU-23] rechaza un alumno inexistente sin escribir', async () => {
    const { caso, alumnos } = escenario({ alumno: 'inexistente' });

    await expect(caso.execute(13, 99, 7)).rejects.toMatchObject({
      codigo: 'ALUMNO_NO_ENCONTRADO',
    });
    expect(alumnos.assignProfesor).not.toHaveBeenCalled();
  });

  it('[ALUM-ASIG-04] [HU-23] rechaza un profesor inexistente sin escribir', async () => {
    const { caso, alumnos } = escenario({ profesor: 'inexistente' });

    await expect(caso.execute(13, 99, 7)).rejects.toMatchObject({
      codigo: 'PROFESOR_NO_ENCONTRADO',
    });
    expect(alumnos.assignProfesor).not.toHaveBeenCalled();
  });

  it('[ALUM-ASIG-02] [HU-23] [RN-26] no persiste cuando el dominio rechaza el alumno inactivo', async () => {
    const { caso, alumnos, alumno, anterior } = escenario({
      alumno: 'inactivo',
    });

    const error = await caso.execute(13, 99, 7).catch((fallo) => fallo);

    expect(error).toBeInstanceOf(ErrorSemantico);
    expect(error).toMatchObject({ codigo: 'ALUMNO_INACTIVO' });
    expect(alumnos.assignProfesor).not.toHaveBeenCalled();
    expect(alumno?.profesorAsignadoId).toBe(anterior.id);
  });

  it('[ALUM-ASIG-12] [HU-23] traduce el conflicto detectado bajo bloqueo', async () => {
    const { caso, alumnos } = escenario({ resultado: false });

    const error = await caso.execute(13, 99, 7).catch((fallo) => fallo);

    expect(error).toBeInstanceOf(ConflictoEstadoError);
    expect(error).toMatchObject({ codigo: 'CONFLICTO' });
    expect(alumnos.assignProfesor).toHaveBeenCalledTimes(1);
  });

  it('[ALUM-ASIG-05] [HU-23] exige un actor identificado', async () => {
    const { caso, alumnos } = escenario();

    await expect(caso.execute(13, 99, 0)).rejects.toMatchObject({
      codigo: 'ACTOR_REQUERIDO',
    });
    expect(
      alumnos.findByIdIncluyendoBajaAisladoConProfesor,
    ).not.toHaveBeenCalled();
  });
});
