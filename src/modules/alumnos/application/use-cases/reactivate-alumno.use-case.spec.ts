import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import { ReactivateAlumnoUseCase } from './reactivate-alumno.use-case.js';

beforeAll(initOrmMetadata);

const alta = new Date('2026-01-01T00:00:00Z');
const baja = new Date('2026-02-01T00:00:00Z');

function crearUsuario(email: string, id: number): Usuario {
  return Object.assign(
    Usuario.crear({
      email,
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Alumno' }),
    }),
    { id, createdAt: alta, createdById: 3 },
  );
}

function crearProfesor(): Profesor {
  return Object.assign(
    Profesor.crear({
      nombre: 'Ana Profesora',
      fechaNacimiento: '1985-05-04',
      numeroDocumento: '30111222',
      numeroTelefono: '1144445555',
      fechaIngreso: alta,
      usuario: crearUsuario('ana-reactivar@gym.test', 88),
    }),
    { id: 99 },
  );
}

function perfilEnBaja(profesor: Profesor | null): Alumno {
  const alumno = Alumno.crear({
    nombre: 'Juan Perez',
    fechaNacimiento: '2000-03-15',
    numeroDocumento: '00123456',
    numeroTelefono: '1155556666',
    fechaIngreso: alta,
    usuario: crearUsuario('alumno-reactivar@gym.test', 21),
    profesorAsignado: profesor,
  });
  alumno.id = 13;
  alumno.createdAt = alta;
  alumno.createdById = 3;
  alumno.darDeBaja();
  Object.assign(alumno, {
    deletedAt: baja,
    deletedById: 4,
    updatedAt: baja,
    updatedById: 4,
  });
  return alumno;
}

function cuentaEnBaja(): Usuario {
  const usuario = crearUsuario('alumno-reactivar@gym.test', 21);
  Object.assign(usuario, {
    deletedAt: baja,
    deletedById: 4,
    updatedAt: baja,
    updatedById: 4,
  });
  return usuario;
}

function escenario(estado: 'baja' | 'activo' | 'inexistente' = 'baja') {
  const profesor = crearProfesor();
  const alumnos = {
    findByIdIncluyendoBajaAisladoConProfesor: vi.fn(),
    reactivateWithUsuario: vi.fn().mockResolvedValue(true),
  };
  alumnos.findByIdIncluyendoBajaAisladoConProfesor.mockImplementation(
    async () => {
      if (estado === 'inexistente') return null;
      const perfil = perfilEnBaja(profesor);
      if (estado === 'activo') Object.assign(perfil, { activo: true });
      return perfil;
    },
  );
  const usuarios = {
    execute: vi.fn().mockImplementation(async () => cuentaEnBaja()),
  };
  const caso = new ReactivateAlumnoUseCase(alumnos, usuarios);
  return { caso, profesor, alumnos, usuarios };
}

describe('ReactivateAlumnoUseCase', () => {
  it('[HU-24] reactiva el perfil y la cuenta con el mismo actor e instante', async () => {
    const { caso, alumnos, usuarios } = escenario();

    const resultado = await caso.execute(13, 19);

    expect(resultado).toEqual({
      id: 13,
      mensaje: 'El alumno fue reactivado correctamente.',
    });
    expect(usuarios.execute).toHaveBeenCalledExactlyOnceWith(21, {
      lecturaAislada: true,
    });
    expect(alumnos.reactivateWithUsuario).toHaveBeenCalledTimes(1);

    const [perfil, cuenta, esperado] = alumnos.reactivateWithUsuario.mock
      .calls[0] as [Alumno, Usuario, unknown];
    expect(esperado).toEqual({
      alumno: {
        perfil: {
          id: 13,
          usuarioId: 21,
          activo: false,
          profesorAsignadoId: 99,
          deletedAt: baja,
          deletedById: 4,
          updatedAt: baja,
          updatedById: 4,
        },
        profesor: { id: 99, activo: true },
      },
      usuario: {
        deletedAt: baja,
        deletedById: 4,
        updatedAt: baja,
        updatedById: 4,
      },
    });

    const auditoria = {
      createdAt: alta,
      createdById: 3,
      deletedAt: null,
      deletedById: null,
      updatedById: 19,
    };
    expect(perfil).toMatchObject(auditoria);
    expect(cuenta).toMatchObject(auditoria);
    expect(perfil.updatedAt).toBeInstanceOf(Date);
    expect(cuenta.updatedAt).toBe(perfil.updatedAt);
  });

  it('[HU-24] conserva la auditoría de la cuenta que ya estaba activa', async () => {
    const { alumnos } = escenario();
    const cuentaActiva = Object.assign(cuentaEnBaja(), {
      deletedAt: null,
      deletedById: null,
      updatedAt: null,
      updatedById: null,
    });

    const caso = new ReactivateAlumnoUseCase(alumnos, {
      execute: vi.fn().mockResolvedValue(cuentaActiva),
    });
    await caso.execute(13, 19);

    const [, cuenta, esperado] = alumnos.reactivateWithUsuario.mock
      .calls[0] as [Alumno, Usuario, { usuario: unknown }];
    expect(esperado.usuario).toEqual({
      deletedAt: null,
      deletedById: null,
      updatedAt: null,
      updatedById: null,
    });
    expect(cuenta).toMatchObject({ updatedAt: null, updatedById: null });
  });

  it.each([
    ['inexistente', 'ALUMNO_NO_ENCONTRADO'],
    ['activo', 'ALUMNO_ACTIVO'],
  ] as const)(
    'rechaza al Alumno %s sin escribir ni leer la cuenta',
    async (estado, codigo) => {
      const { caso, usuarios, alumnos } = escenario(estado);

      await expect(caso.execute(13, 19)).rejects.toMatchObject({ codigo });

      expect(usuarios.execute).not.toHaveBeenCalled();
      expect(alumnos.reactivateWithUsuario).not.toHaveBeenCalled();
    },
  );

  it('[HU-24] rechaza la cuenta ausente sin escribir el perfil', async () => {
    const { caso, usuarios, alumnos } = escenario();
    usuarios.execute.mockResolvedValueOnce(null);

    await expect(caso.execute(13, 19)).rejects.toMatchObject({
      codigo: 'USUARIO_NO_ENCONTRADO',
    });

    expect(alumnos.reactivateWithUsuario).not.toHaveBeenCalled();
  });

  it('[HU-24] reintenta una sola vez cuando la escritura detecta un cambio y luego confirma', async () => {
    const { caso, alumnos } = escenario();
    alumnos.reactivateWithUsuario
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    await expect(caso.execute(13, 19)).resolves.toMatchObject({ id: 13 });

    expect(
      alumnos.findByIdIncluyendoBajaAisladoConProfesor,
    ).toHaveBeenCalledTimes(2);
    expect(alumnos.reactivateWithUsuario).toHaveBeenCalledTimes(2);
  });

  it('[HU-24] termina en conflicto de estado cuando el cambio persiste', async () => {
    const { caso, alumnos } = escenario();
    alumnos.reactivateWithUsuario.mockResolvedValue(false);

    await expect(caso.execute(13, 19)).rejects.toMatchObject({
      codigo: 'CONFLICTO',
    });

    expect(alumnos.reactivateWithUsuario).toHaveBeenCalledTimes(2);
  });

  it('[HU-24] conserva ALUMNO_ACTIVO cuando otra reactivación ganó la carrera', async () => {
    const { caso, alumnos } = escenario();
    const ganador = perfilEnBaja(crearProfesor());
    ganador.activo = true;
    alumnos.reactivateWithUsuario.mockResolvedValue(false);
    alumnos.findByIdIncluyendoBajaAisladoConProfesor
      .mockImplementationOnce(async () => perfilEnBaja(crearProfesor()))
      .mockImplementationOnce(async () => perfilEnBaja(crearProfesor()))
      .mockImplementationOnce(async () => ganador);

    await expect(caso.execute(13, 19)).rejects.toMatchObject({
      codigo: 'ALUMNO_ACTIVO',
    });
  });

  it('[HU-24] exige un actor identificado antes de leer', async () => {
    const { caso, alumnos } = escenario();

    await expect(caso.execute(13, 0)).rejects.toMatchObject({
      codigo: 'ACTOR_REQUERIDO',
    });

    expect(
      alumnos.findByIdIncluyendoBajaAisladoConProfesor,
    ).not.toHaveBeenCalled();
  });
});
