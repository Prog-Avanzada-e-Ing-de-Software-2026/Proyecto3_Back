import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import { DeactivateAlumnoUseCase } from './deactivate-alumno.use-case.js';

beforeAll(initOrmMetadata);

const alta = new Date('2026-01-01T00:00:00Z');

function escenario(estado: 'activo' | 'baja' | 'inexistente' = 'activo') {
  const usuario = Object.assign(
    Usuario.crear({
      email: 'alumno@gym.test',
      passwordHash: 'hash',
      rol: Rol.crear({ nombre: 'Alumno' }),
    }),
    { id: 21, createdAt: alta, createdById: 3 },
  );
  const alumno = Object.assign(new Alumno(), {
    id: 13,
    usuario,
    createdAt: alta,
    createdById: 3,
    activo: estado !== 'baja',
  });
  const alumnos = {
    findByIdIncluyendoBaja: vi
      .fn()
      .mockResolvedValue(estado === 'inexistente' ? null : alumno),
  };
  const usuarios = { execute: vi.fn().mockResolvedValue(usuario) };
  const transaccion = { commit: vi.fn().mockResolvedValue(undefined) };
  const caso = new DeactivateAlumnoUseCase(alumnos, usuarios, transaccion);
  return { caso, alumno, usuario, alumnos, usuarios, transaccion };
}

describe('DeactivateAlumnoUseCase', () => {
  it('[RN-34] prepara ambas bajas con el mismo actor e instante sin modificar el alta', async () => {
    const { caso, alumno, usuario, usuarios, transaccion } = escenario();

    await caso.execute(alumno.id, 19);

    expect(usuarios.execute).toHaveBeenCalledExactlyOnceWith(usuario.id);
    expect(transaccion.commit).toHaveBeenCalledExactlyOnceWith(alumno, usuario);
    expect(alumno.estaActivo()).toBe(false);
    expect(usuario.estaActivo()).toBe(false);
    const audit = {
      createdAt: alta,
      createdById: 3,
      deletedAt: expect.any(Date),
      deletedById: 19,
      updatedAt: alumno.deletedAt,
      updatedById: 19,
    };
    expect(alumno).toMatchObject(audit);
    expect(usuario).toMatchObject({ ...audit, deletedAt: alumno.deletedAt });
  });

  it.each([
    ['inexistente', 'ALUMNO_NO_ENCONTRADO'],
    ['baja', 'ALUMNO_YA_DADO_DE_BAJA'],
  ] as const)(
    'rechaza al Alumno %s sin intentar guardarlo',
    async (estado, codigo) => {
      const { caso, alumno, usuario, usuarios, transaccion } =
        escenario(estado);

      await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
        codigo,
      });

      expect(usuarios.execute).not.toHaveBeenCalled();
      expect(transaccion.commit).not.toHaveBeenCalled();
      expect(usuario.estaActivo()).toBe(true);
    },
  );

  it('detecta la baja concurrente si la cuenta dejó de estar activa entre lecturas', async () => {
    const { caso, alumno, alumnos, usuarios, transaccion } = escenario();
    const bajaConcurrente = Object.assign(new Alumno(), alumno, {
      activo: false,
    });
    alumnos.findByIdIncluyendoBaja
      .mockResolvedValueOnce(alumno)
      .mockResolvedValueOnce(bajaConcurrente);
    usuarios.execute.mockResolvedValue(null);

    await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
      codigo: 'ALUMNO_YA_DADO_DE_BAJA',
    });

    expect(transaccion.commit).not.toHaveBeenCalled();
  });

  it('no da de baja el perfil si no encuentra su cuenta activa', async () => {
    const { caso, alumno, usuarios, transaccion } = escenario();
    usuarios.execute.mockResolvedValue(null);

    await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
      codigo: 'USUARIO_NO_ENCONTRADO',
    });

    expect(alumno.estaActivo()).toBe(true);
    expect(transaccion.commit).not.toHaveBeenCalled();
  });
});
