import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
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
    profesorAsignado: { id: 99 } as Profesor,
  });
  const alumnos = {
    findByIdIncluyendoBajaAislado: vi
      .fn()
      .mockResolvedValue(estado === 'inexistente' ? null : alumno),
    deactivateWithUsuario: vi.fn().mockResolvedValue(true),
  };
  const usuarios = { execute: vi.fn().mockResolvedValue(usuario) };
  const caso = new DeactivateAlumnoUseCase(alumnos, usuarios);
  return { caso, alumno, usuario, alumnos, usuarios };
}

describe('DeactivateAlumnoUseCase', () => {
  it('[RN-34] prepara ambas bajas con el mismo actor e instante sin modificar el alta', async () => {
    const { caso, alumno, usuario, usuarios, alumnos } = escenario();

    await caso.execute(alumno.id, 19);

    expect(usuarios.execute).toHaveBeenCalledExactlyOnceWith(usuario.id, {
      lecturaAislada: true,
    });
    expect(alumnos.deactivateWithUsuario).toHaveBeenCalledExactlyOnceWith(
      alumno,
      usuario,
      {
        alumno: expect.objectContaining({
          activo: true,
          profesorAsignadoId: 99,
        }),
        usuario: expect.objectContaining({ deletedAt: null }),
      },
    );
    expect(alumno.profesorAsignadoId).toBe(99);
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
      const { caso, alumno, usuario, usuarios, alumnos } = escenario(estado);

      await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
        codigo,
      });

      expect(usuarios.execute).not.toHaveBeenCalled();
      expect(alumnos.deactivateWithUsuario).not.toHaveBeenCalled();
      expect(usuario.estaActivo()).toBe(true);
    },
  );
  it('[HU-20] devuelve el conflicto de baja cuando la cuenta desaparece entre lecturas', async () => {
    const { caso, alumno, alumnos, usuarios } = escenario();
    const dadoDeBaja = Object.assign(new Alumno(), {
      id: alumno.id,
      usuario: alumno.usuario,
      activo: false,
    });
    alumnos.findByIdIncluyendoBajaAislado
      .mockResolvedValueOnce(alumno)
      .mockResolvedValueOnce(dadoDeBaja);
    usuarios.execute.mockResolvedValueOnce(null);

    await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
      codigo: 'ALUMNO_YA_DADO_DE_BAJA',
    });
    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.deletedAt).toBeNull();
    expect(alumnos.deactivateWithUsuario).not.toHaveBeenCalled();
  });

  it('rechaza la cuenta ausente sin mutar ni escribir el perfil activo', async () => {
    const { caso, alumno, usuarios, alumnos } = escenario();
    usuarios.execute.mockResolvedValueOnce(null);

    await expect(caso.execute(alumno.id, 19)).rejects.toMatchObject({
      codigo: 'USUARIO_NO_ENCONTRADO',
    });
    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.deletedAt).toBeNull();
    expect(alumnos.deactivateWithUsuario).not.toHaveBeenCalled();
  });
});
