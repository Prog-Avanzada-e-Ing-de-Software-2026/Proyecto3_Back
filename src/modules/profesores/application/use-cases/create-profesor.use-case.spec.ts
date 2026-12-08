import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import {
  RolRepositoryFalso,
  UsuarioRepositoryFalso,
} from '../../../../../test/support/fakes-auth.js';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { CreateUsuarioUseCase } from '../../../auth/application/use-cases/create-usuario.use-case.js';
import { FindRolByNombreUseCase } from '../../../auth/application/use-cases/find-rol-by-nombre.use-case.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import type { Profesor } from '../../domain/entities/profesor.entity.js';
import { CreateProfesorUseCase } from './create-profesor.use-case.js';

const dto = {
  nombre: 'Ana Pérez',
  numeroDocumento: ' 0123456 ',
  numeroTelefono: '12345678',
  fechaNacimiento: '1994-03-01',
  email: 'profesor@gym.com',
};
const momento = new Date('2026-12-07T19:00:00.000Z');

beforeAll(initOrmMetadata);
afterEach(() => vi.useRealTimers());

function armar(existeProfesor = false) {
  const roles = new RolRepositoryFalso();
  roles.precargar(Rol.crear({ nombre: 'Profesor' }));
  const usuarios = new UsuarioRepositoryFalso();
  const createUsuario = new CreateUsuarioUseCase(
    usuarios,
    new FindRolByNombreUseCase(roles),
    { hash: async (password) => `hash:${password}`, verify: async () => false },
  );
  const createWithUsuario = vi.fn(async (profesor: Profesor) => {
    profesor.id = 1;
  });
  const caso = new CreateProfesorUseCase(
    {
      findActivoById: async () => null,
      findByIdParaBaja: async () => null,
      deactivateWithUsuarioAndDeasignacion: async () => false,
      findByIdIncluyendoBaja: async () => null,
      findActivoByUsuarioId: async () => null,
      existsByNumeroDocumentoIncluyendoBaja: async () => existeProfesor,
      createWithUsuario,
      updateWithUsuario: async () => false,
      reactivateWithUsuario: async () => undefined,
      listProfesores: async () => ({ items: [], total: 0 }),
    },
    createUsuario,
  );

  return { caso, createWithUsuario };
}

it('[PROF-ALTA-01] crea un profesor activo con el instante del alta y el mismo actor en ambos registros', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(momento);
  const { caso, createWithUsuario } = armar();

  await expect(caso.execute(dto, 42)).resolves.toEqual({
    id: 1,
    mensaje: 'El profesor fue registrado correctamente.',
  });
  expect(createWithUsuario).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      activo: true,
      numeroDocumento: '0123456',
      fechaIngreso: momento,
      createdAt: momento,
      createdById: 42,
      usuario: expect.objectContaining({
        email: dto.email,
        passwordHash: 'hash:0123456',
        createdAt: momento,
        createdById: 42,
        rol: expect.objectContaining({ nombre: 'Profesor' }),
      }),
    }),
  );
});

it('[PROF-ALTA-04][RN-25] rechaza el documento duplicado sin escribir el alta', async () => {
  const { caso, createWithUsuario } = armar(true);

  await expect(caso.execute(dto, 42)).rejects.toMatchObject({
    codigo: 'PROFESOR_DOCUMENTO_DUPLICADO',
  });
  expect(createWithUsuario).not.toHaveBeenCalled();
});
