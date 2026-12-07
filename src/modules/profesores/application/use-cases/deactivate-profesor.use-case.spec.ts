import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import { DeactivateProfesorUseCase } from './deactivate-profesor.use-case.js';

beforeAll(initOrmMetadata);

function escenario() {
  const usuario = Object.assign(
    Usuario.crear({
      email: 'profesor@gym.test',
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Profesor' }),
    }),
    { id: 21 },
  );
  const profesor = Object.assign(new Profesor(), { id: 13, usuario });
  const profesores = {
    findByIdIncluyendoBaja: vi.fn().mockResolvedValue(profesor),
  };
  const usuarios = { execute: vi.fn().mockResolvedValue(usuario) };
  const transaccion = { commit: vi.fn().mockResolvedValue(undefined) };
  const caso = new DeactivateProfesorUseCase(profesores, usuarios, transaccion);
  return { caso, profesor, usuario, profesores, usuarios, transaccion };
}

describe('DeactivateProfesorUseCase', () => {
  it('[HU-21] resuelve la cuenta dueña y entrega el actor y un instante al puerto transaccional', async () => {
    const { caso, profesor, usuario, usuarios, transaccion } = escenario();
    await caso.execute(profesor.id, 19);
    expect(usuarios.execute).toHaveBeenCalledExactlyOnceWith(usuario.id);
    expect(transaccion.commit).toHaveBeenCalledExactlyOnceWith(
      profesor,
      usuario,
      19,
      expect.any(Date),
    );
    expect(profesor.estaActivo()).toBe(true);
    expect(usuario.estaActivo()).toBe(true);
  });
});
