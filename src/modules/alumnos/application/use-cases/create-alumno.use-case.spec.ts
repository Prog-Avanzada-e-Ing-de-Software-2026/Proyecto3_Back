import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import {
  RolRepositoryFalso,
  UsuarioRepositoryFalso,
} from '../../../../../test/support/fakes-auth.js';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { CreateUsuarioUseCase } from '../../../auth/application/use-cases/create-usuario.use-case.js';
import { FindRolByNombreUseCase } from '../../../auth/application/use-cases/find-rol-by-nombre.use-case.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { FindProfesorByIdIncluyendoBajaUseCase } from '../../../profesores/application/use-cases/find-profesor-by-id-incluyendo-baja.use-case.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import type { Alumno } from '../../domain/entities/alumno.entity.js';
import type { EstadoProfesorParaAltaAlumno } from '../helpers/estado-profesor-para-alta-alumno.helper.js';
import type { ResultadoPersistenciaAltaAlumno } from '../../domain/interfaces/alumno.repository.interface.js';
import { CreateAlumnoUseCase } from './create-alumno.use-case.js';

const momento = new Date('2026-12-07T19:00:00.000Z');
const dto = {
  nombre: 'Ana Pérez',
  numeroDocumento: ' 0123456 ',
  numeroTelefono: '+54 9 353 4123456',
  fechaNacimiento: '1994-03-01',
  email: '  ALUMNO@gym.test ',
  profesorId: 10,
};

beforeAll(initOrmMetadata);
afterEach(() => vi.useRealTimers());

function armar(
  estado: 'activo' | 'inactivo' | 'inexistente' = 'activo',
  duplicado = false,
  emailDuplicado?: string,
  resultado: ResultadoPersistenciaAltaAlumno = 'creado',
) {
  const rol = Rol.crear({ nombre: 'Alumno' });
  const roles = new RolRepositoryFalso();
  roles.precargar(rol);
  const usuarios = new UsuarioRepositoryFalso();
  if (emailDuplicado !== undefined) {
    usuarios.precargar(
      Usuario.crear({
        email: emailDuplicado,
        passwordHash: 'hash',
        rol: Rol.crear({ nombre: 'Alumno' }),
      }),
    );
  }
  const crearUsuario = new CreateUsuarioUseCase(
    usuarios,
    new FindRolByNombreUseCase(roles),
    { hash: async (password) => `hash:${password}`, verify: async () => false },
  );
  const prepararUsuario = vi.spyOn(crearUsuario, 'execute');
  const profesor = Profesor.crear({
    nombre: 'Profesor',
    fechaNacimiento: '1985-01-01',
    numeroDocumento: '11111111',
    numeroTelefono: '1111111',
    fechaIngreso: momento,
    usuario: Usuario.crear({
      email: 'profesor@gym.test',
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Profesor' }),
    }),
  });
  profesor.id = dto.profesorId;
  if (estado === 'inactivo') profesor.darDeBaja();
  const buscarProfesor = vi.fn(async () =>
    estado === 'inexistente' ? null : profesor,
  );
  const consulta = new FindProfesorByIdIncluyendoBajaUseCase({
    findByIdIncluyendoBaja: buscarProfesor,
  });
  const createWithUsuario = vi.fn(
    async (alumno: Alumno, _esperado: EstadoProfesorParaAltaAlumno) => {
      if (resultado === 'creado') alumno.id = 1;
      return resultado;
    },
  );
  const existeDocumento = vi.fn(async () => duplicado);
  const caso = new CreateAlumnoUseCase(
    {
      findByIdParaBaja: async () => null,
      findByIdParaEdicion: async () => null,
      updateWithUsuario: async () => false,
      findAllAsignadosIncluyendoBaja: async () => [],
      deactivateWithUsuario: async () => false,
      findByIdParaReactivacion: async () => null,
      findByIdParaAsignacion: async () => null,
      assignProfesor: async () => false,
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
      existsByNumeroDocumentoIncluyendoBaja: existeDocumento,
      createWithUsuario,
    },
    crearUsuario,
    consulta,
  );
  return {
    caso,
    profesor,
    buscarProfesor,
    createWithUsuario,
    existeDocumento,
    prepararUsuario,
  };
}

it.each([undefined, '2025-12-07T19:00:00-03:00'])(
  '[HU 16][RN-32][RN-33] registra el par auditado y respeta la fecha de ingreso %s',
  async (fechaIngreso) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(momento);
    const {
      caso,
      profesor,
      buscarProfesor,
      createWithUsuario,
      existeDocumento,
    } = armar();

    await expect(
      caso.execute(
        {
          ...dto,
          ...(fechaIngreso ? { fechaIngreso } : {}),
          observaciones: null,
        },
        42,
      ),
    ).resolves.toEqual({
      id: 1,
      mensaje: 'El alumno fue registrado correctamente.',
    });
    expect(existeDocumento).toHaveBeenCalledExactlyOnceWith(
      '0123456',
      undefined,
    );
    expect(buscarProfesor).toHaveBeenCalledExactlyOnceWith(dto.profesorId);
    const auditoria = {
      createdAt: momento,
      createdById: 42,
      updatedAt: null,
      updatedById: null,
      deletedAt: null,
      deletedById: null,
    };
    expect(createWithUsuario).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        ...auditoria,
        activo: true,
        profesorAsignado: profesor,
        numeroDocumento: '0123456',
        observaciones: null,
        fechaIngreso: fechaIngreso ? new Date(fechaIngreso) : momento,
        usuario: expect.objectContaining({
          ...auditoria,
          email: 'alumno@gym.test',
          passwordHash: 'hash:0123456',
          rol: expect.objectContaining({ nombre: 'Alumno' }),
        }),
      }),
      { id: dto.profesorId, activo: true },
    );
    expect(profesor.updatedAt).toBeNull();
  },
);

it.each([
  ['activo', true, 'ALUMNO_DOCUMENTO_DUPLICADO'],
  ['inactivo', false, 'PROFESOR_INACTIVO'],
  ['inexistente', false, 'PROFESOR_NO_ENCONTRADO'],
] as const)(
  '[HU 16][RN-25][RN-26] rechaza %s/%s sin crear registros',
  async (estado, duplicado, codigo) => {
    const { caso, prepararUsuario, createWithUsuario } = armar(
      estado,
      duplicado,
    );

    await expect(caso.execute(dto, 42)).rejects.toMatchObject({ codigo });
    expect(prepararUsuario).not.toHaveBeenCalled();
    expect(createWithUsuario).not.toHaveBeenCalled();
  },
);

it('[ALUM-ALTA-06][RN-32] rechaza el email de un usuario existente sin preparar el alta', async () => {
  const { caso, createWithUsuario } = armar('activo', false, 'alumno@gym.test');

  await expect(caso.execute(dto, 42)).rejects.toMatchObject({
    codigo: 'USUARIO_DUPLICADO',
  });
  expect(createWithUsuario).not.toHaveBeenCalled();
});

it.each([
  ['profesor_no_encontrado', 'no_encontrado', 'PROFESOR_NO_ENCONTRADO'],
  ['profesor_estado_modificado', 'conflicto', 'PROFESOR_INACTIVO'],
] as const)(
  '[HU 16] traduce el resultado %s del puerto sin reintentar ni informar éxito',
  async (resultado, categoria, codigo) => {
    const { caso, createWithUsuario } = armar(
      'activo',
      false,
      undefined,
      resultado,
    );

    await expect(caso.execute(dto, 42)).rejects.toMatchObject({
      categoria,
      codigo,
    });
    expect(createWithUsuario).toHaveBeenCalledTimes(1);
  },
);
