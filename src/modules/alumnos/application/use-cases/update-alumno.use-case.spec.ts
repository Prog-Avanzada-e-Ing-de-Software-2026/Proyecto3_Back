import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { UsuarioRepositoryFalso } from '../../../../../test/support/fakes-auth.js';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { PrepareUsuarioEmailUseCase } from '../../../auth/application/use-cases/prepare-usuario-email.use-case.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type { UpdateAlumnoDto } from '../../presentation/dto/update-alumno.dto.js';
import { UpdateAlumnoUseCase } from './update-alumno.use-case.js';

const alta = new Date('2026-01-01T10:00:00.000Z');
const momento = new Date('2026-12-07T19:00:00.000Z');

const dto: UpdateAlumnoDto = {
  nombre: 'Juan Pablo Pérez',
  fechaNacimiento: '2000-04-16',
  numeroDocumento: '30123456',
  numeroTelefono: '3534123456',
  email: 'juan@gym.test',
};

beforeAll(initOrmMetadata);
afterEach(() => vi.useRealTimers());

function armar(
  opciones: {
    inexistente?: boolean;
    documentoOcupado?: boolean;
    emailDuplicado?: string;
    actualizado?: boolean;
  } = {},
) {
  const usuario = Object.assign(
    Usuario.crear({
      email: 'juan@gym.test',
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Alumno' }),
    }),
    { id: 21, createdAt: alta, createdById: 1 },
  );
  const profesor = Object.assign(
    Profesor.crear({
      nombre: 'Profesor',
      fechaNacimiento: '1985-01-01',
      numeroDocumento: '100',
      numeroTelefono: '123',
      fechaIngreso: alta,
      usuario: Usuario.crear({
        email: 'profesor@gym.test',
        passwordHash: 'hash',
        rol: Rol.crear({ nombre: 'Profesor' }),
      }),
    }),
    { id: 10 },
  );
  const alumno = Object.assign(
    Alumno.crear({
      nombre: 'Juan Pérez',
      fechaNacimiento: '2000-03-15',
      numeroDocumento: '30123456',
      numeroTelefono: '3534123456',
      fechaIngreso: alta,
      observaciones: 'Original',
      profesorAsignado: profesor,
      usuario,
    }),
    { id: 20, createdAt: alta, createdById: 1 },
  );
  const findByIdParaEdicion = vi.fn(async () =>
    opciones.inexistente ? null : alumno,
  );
  const existeDocumento = vi.fn(
    async (_numeroDocumento: string, _excluirAlumnoId?: number) =>
      opciones.documentoOcupado ?? false,
  );
  const updateWithUsuario = vi.fn(
    async (
      _alumno: Alumno,
      _email: string,
      _actualizarFechaIngreso: boolean,
      _actualizarObservaciones: boolean,
    ) => opciones.actualizado ?? true,
  );
  const alumnos = {
    existsByNumeroDocumentoIncluyendoBaja: existeDocumento,
    createWithUsuario: async () => 'creado' as const,
    updateWithUsuario,
    findByIdParaBaja: async () => null,
    findByIdParaEdicion,
    findByIdParaReactivacion: async () => null,
    findByIdParaAsignacion: async () => null,
    assignProfesor: async () => false,
    findAllAsignadosIncluyendoBaja: async () => [],
    deactivateWithUsuario: async () => false,
    reactivateWithUsuario: async () => false,
    findById: async () => null,
    listarAsignados: async () => ({
      items: [],
      page: 1,
      limit: 10,
      totalPages: 0,
    }),
    listAlumnosNomina: async () => ({ items: [], total: 0 }),
    findByIdIncluyendoBaja: async () => null,
    findActivoByUsuarioId: async () => null,
  } satisfies IAlumnoRepository;
  const usuarios = new UsuarioRepositoryFalso([usuario]);
  if (opciones.emailDuplicado !== undefined) {
    usuarios.precargar(
      Object.assign(
        Usuario.crear({
          email: opciones.emailDuplicado,
          passwordHash: 'hash',
          rol: Rol.crear({ nombre: 'Alumno' }),
        }),
        { id: 22, createdAt: alta },
      ),
    );
  }
  const caso = new UpdateAlumnoUseCase(
    alumnos,
    new PrepareUsuarioEmailUseCase(usuarios),
  );
  return {
    caso,
    alumno,
    usuario,
    findByIdParaEdicion,
    existeDocumento,
    updateWithUsuario,
  };
}

it('[ALUM-MOD-07] [HU-18] excluye al propio alumno, normaliza los datos y audita con el actor', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(momento);
  const { caso, alumno, existeDocumento, updateWithUsuario } = armar();

  await expect(caso.execute(20, dto, 42)).resolves.toEqual({
    id: 20,
    mensaje: 'El alumno fue modificado correctamente.',
  });
  expect(existeDocumento).toHaveBeenCalledExactlyOnceWith('30123456', 20);
  expect(alumno).toMatchObject({
    nombre: dto.nombre,
    fechaNacimiento: dto.fechaNacimiento,
    numeroTelefono: dto.numeroTelefono,
    fechaIngreso: alta,
    observaciones: 'Original',
    updatedAt: momento,
    updatedById: 42,
  });
  expect(updateWithUsuario).toHaveBeenCalledExactlyOnceWith(
    alumno,
    'juan@gym.test',
    false,
    false,
  );
});

it('[ALUM-MOD-05] [HU-18] [RN-25] rechaza el documento de otro alumno sin escribir', async () => {
  const { caso, updateWithUsuario } = armar({ documentoOcupado: true });

  await expect(caso.execute(20, dto, 42)).rejects.toMatchObject({
    codigo: 'ALUMNO_DOCUMENTO_DUPLICADO',
  });
  expect(updateWithUsuario).not.toHaveBeenCalled();
});

it('[ALUM-MOD-06] [HU-18] rechaza el email de otra cuenta sin escribir', async () => {
  const { caso, updateWithUsuario } = armar({
    emailDuplicado: 'otro@gym.test',
  });

  await expect(
    caso.execute(20, { ...dto, email: 'OTRO@gym.test' }, 42),
  ).rejects.toMatchObject({ codigo: 'USUARIO_DUPLICADO' });
  expect(updateWithUsuario).not.toHaveBeenCalled();
});

const casosOpcionales: Array<
  [{ fechaIngreso?: string; observaciones?: string | null }, boolean, boolean]
> = [
  [{}, false, false],
  [{ fechaIngreso: '2026-12-02T10:00:00.000Z' }, true, false],
  [{ observaciones: 'Nueva' }, false, true],
  [
    { fechaIngreso: '2026-12-02T10:00:00.000Z', observaciones: null },
    true,
    true,
  ],
];

it.each(casosOpcionales)(
  '[ALUM-MOD-10] [HU-18] informa al repositorio qué campos opcionales se enviaron',
  async (cambios, fechaEnviada, observacionesEnviadas) => {
    const { caso, updateWithUsuario } = armar();

    await caso.execute(20, { ...dto, ...cambios }, 42);

    expect(updateWithUsuario).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      'juan@gym.test',
      fechaEnviada,
      observacionesEnviadas,
    );
    const alumno = updateWithUsuario.mock.calls[0][0];
    expect(alumno.fechaIngreso).toEqual(
      cambios.fechaIngreso === undefined
        ? alta
        : new Date(cambios.fechaIngreso),
    );
    expect(alumno.observaciones).toBe(
      observacionesEnviadas ? (cambios.observaciones ?? null) : 'Original',
    );
  },
);

it('[ALUM-MOD-02] [HU-18] no encuentra al alumno antes de validar ni escribir', async () => {
  const { caso, existeDocumento, updateWithUsuario } = armar({
    inexistente: true,
  });

  await expect(caso.execute(20, dto, 42)).rejects.toMatchObject({
    codigo: 'ALUMNO_NO_ENCONTRADO',
  });
  expect(existeDocumento).not.toHaveBeenCalled();
  expect(updateWithUsuario).not.toHaveBeenCalled();
});

it('[ALUM-MOD-14] [HU-18] informa que el alumno desapareció si la escritura no lo encuentra', async () => {
  const { caso, updateWithUsuario } = armar({ actualizado: false });

  await expect(caso.execute(20, dto, 42)).rejects.toMatchObject({
    codigo: 'ALUMNO_NO_ENCONTRADO',
  });
  expect(updateWithUsuario).toHaveBeenCalledTimes(1);
});
