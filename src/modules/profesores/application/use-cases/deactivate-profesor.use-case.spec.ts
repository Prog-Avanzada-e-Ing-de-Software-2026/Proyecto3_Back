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

  it('[RN-34] no baja el perfil si no encuentra su cuenta activa', async () => {
    const { caso, profesor, usuarios, transaccion } = escenario();
    usuarios.execute.mockResolvedValue(null);
    await expect(caso.execute(profesor.id, 19)).rejects.toMatchObject({
      codigo: 'USUARIO_NO_ENCONTRADO',
    });
    expect(profesor.estaActivo()).toBe(true);
    expect(transaccion.commit).not.toHaveBeenCalled();
  });

  it('[HU-21] reconoce una baja concurrente que confirma durante la lectura de la cuenta', async () => {
    const { caso, profesor, profesores, usuarios, transaccion } = escenario();
    profesores.findByIdIncluyendoBaja
      .mockResolvedValueOnce(profesor)
      .mockResolvedValueOnce(
        Object.assign(new Profesor(), profesor, { activo: false }),
      );
    usuarios.execute.mockResolvedValue(null);
    await expect(caso.execute(profesor.id, 19)).rejects.toMatchObject({
      codigo: 'PROFESOR_YA_DADO_DE_BAJA',
    });
    expect(profesores.findByIdIncluyendoBaja).toHaveBeenLastCalledWith(
      profesor.id,
      true,
    );
    expect(transaccion.commit).not.toHaveBeenCalled();
  });
});
