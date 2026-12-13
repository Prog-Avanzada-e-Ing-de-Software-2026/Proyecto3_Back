import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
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
    findByIdParaBaja: vi.fn().mockResolvedValue(profesor),
    deactivateWithUsuarioAndDeasignacion: vi.fn().mockResolvedValue(true),
  };
  const usuarios = { execute: vi.fn().mockResolvedValue(usuario) };
  const asignado = Object.assign(new Alumno(), {
    id: 8,
    usuario,
    profesorAsignado: profesor,
  });
  const ajeno = Object.assign(new Alumno(), { id: 9, usuario });
  const alumnos = { execute: vi.fn().mockResolvedValue([asignado, ajeno]) };
  const caso = new DeactivateProfesorUseCase(profesores, usuarios, alumnos);
  return {
    caso,
    profesor,
    usuario,
    profesores,
    usuarios,
    alumnos,
    asignado,
    ajeno,
  };
}

describe('DeactivateProfesorUseCase', () => {
  it('[HU-21] resuelve los agregados y entrega las modificaciones auditadas al repositorio', async () => {
    const {
      caso,
      profesor,
      usuario,
      usuarios,
      profesores,
      alumnos,
      asignado,
      ajeno,
    } = escenario();
    await caso.execute(profesor.id, 19);
    expect(usuarios.execute).toHaveBeenCalledExactlyOnceWith(usuario.id, {
      lecturaAislada: true,
    });
    expect(
      profesores.deactivateWithUsuarioAndDeasignacion,
    ).toHaveBeenCalledExactlyOnceWith(
      profesor,
      usuario,
      [asignado],
      expect.objectContaining({
        profesor: expect.objectContaining({ activo: true }),
      }),
    );
    expect(alumnos.execute).toHaveBeenCalledExactlyOnceWith(profesor.id);
    expect(profesor.estaActivo()).toBe(false);
    expect(usuario).toMatchObject({
      deletedAt: profesor.deletedAt,
      deletedById: 19,
      updatedAt: profesor.deletedAt,
      updatedById: 19,
    });
    expect(asignado).toMatchObject({
      updatedAt: profesor.deletedAt,
      updatedById: 19,
      profesorAsignado: null,
      deletedAt: null,
      activo: true,
    });
    expect(ajeno).toMatchObject({
      updatedAt: null,
      updatedById: null,
      activo: true,
    });
  });
  it('[HU-21] devuelve el conflicto de baja cuando la cuenta desaparece entre lecturas', async () => {
    const { caso, profesor, profesores, usuarios } = escenario();
    const dadoDeBaja = Object.assign(new Profesor(), {
      id: profesor.id,
      usuario: profesor.usuario,
      activo: false,
    });
    profesores.findByIdParaBaja
      .mockResolvedValueOnce(profesor)
      .mockResolvedValueOnce(dadoDeBaja);
    usuarios.execute.mockResolvedValueOnce(null);

    await expect(caso.execute(profesor.id, 19)).rejects.toMatchObject({
      codigo: 'PROFESOR_YA_DADO_DE_BAJA',
    });
    expect(profesor.estaActivo()).toBe(true);
    expect(profesor.deletedAt).toBeNull();
    expect(
      profesores.deactivateWithUsuarioAndDeasignacion,
    ).not.toHaveBeenCalled();
  });

  it('rechaza la cuenta ausente sin mutar ni escribir el perfil activo', async () => {
    const { caso, profesor, usuarios, profesores } = escenario();
    usuarios.execute.mockResolvedValueOnce(null);

    await expect(caso.execute(profesor.id, 19)).rejects.toMatchObject({
      codigo: 'USUARIO_NO_ENCONTRADO',
    });
    expect(profesor.estaActivo()).toBe(true);
    expect(profesor.deletedAt).toBeNull();
    expect(
      profesores.deactivateWithUsuarioAndDeasignacion,
    ).not.toHaveBeenCalled();
  });

  it.each([
    [null, 'PROFESOR_NO_ENCONTRADO'],
    [false, 'PROFESOR_YA_DADO_DE_BAJA'],
  ] as const)('rechaza el perfil %s sin escribir', async (activo, codigo) => {
    const { caso, profesor, profesores, usuarios, alumnos } = escenario();
    profesor.activo = false;
    if (activo === null)
      profesores.findByIdParaBaja.mockResolvedValueOnce(null);
    await expect(caso.execute(profesor.id, 19)).rejects.toMatchObject({
      codigo,
    });
    expect(usuarios.execute).not.toHaveBeenCalled();
    expect(alumnos.execute).not.toHaveBeenCalled();
    expect(
      profesores.deactivateWithUsuarioAndDeasignacion,
    ).not.toHaveBeenCalled();
  });
});
