import { beforeAll, describe, expect, it } from 'vitest';
import { PermisoRepositoryFalso } from '../../../../../test/support/fakes-auth.js';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Permiso } from '../../domain/entities/permiso.entity.js';
import { UpdatePermisoUseCase } from './update-permiso.use-case.js';

beforeAll(() => {
  initOrmMetadata();
});

function permisoGuardado(nombre: string, id = 1): Permiso {
  const permiso = Permiso.crear({ nombre });
  permiso.id = id;
  permiso.createdAt = new Date('2026-01-01T10:00:00.000Z');

  return permiso;
}

describe('UpdatePermisoUseCase', () => {
  it('[identidad-usuario] edita nombre y descripción y registra la edición', async () => {
    const permisos = new PermisoRepositoryFalso();
    permisos.precargar(permisoGuardado('recurso:crear'));

    const permiso = await new UpdatePermisoUseCase(permisos).execute(
      1,
      { nombre: 'recurso:editar', descripcion: 'Alta y baja de material' },
      3,
    );

    expect(permiso).toEqual({
      id: 1,
      nombre: 'recurso:editar',
      descripcion: 'Alta y baja de material',
    });
    expect((await permisos.findById(permiso.id))?.updatedById).toBe(3);
  });

  it('[identidad-usuario] rechaza renombrar un permiso requerido', async () => {
    const permisos = new PermisoRepositoryFalso();
    permisos.precargar(permisoGuardado('rol:consultar'));

    await expect(
      new UpdatePermisoUseCase(permisos).execute(1, { nombre: 'rol:leer' }),
    ).rejects.toMatchObject({ codigo: 'NOMBRE_REQUERIDO' });
  });

  it('[identidad-usuario] rechaza un nombre que ya usa otro permiso', async () => {
    const permisos = new PermisoRepositoryFalso();
    permisos.precargar(
      permisoGuardado('recurso:crear', 1),
      permisoGuardado('otro-recurso:editar', 2),
    );

    await expect(
      new UpdatePermisoUseCase(permisos).execute(1, {
        nombre: 'otro-recurso:editar',
      }),
    ).rejects.toMatchObject({ codigo: 'PERMISO_DUPLICADO' });
  });

  it('[identidad-usuario] rechaza una edición sin campos y no escribe', async () => {
    const permisos = new PermisoRepositoryFalso();
    permisos.precargar(permisoGuardado('recurso:crear'));

    await expect(
      new UpdatePermisoUseCase(permisos).execute(1, {}),
    ).rejects.toMatchObject({
      codigo: 'SIN_CAMBIOS',
    });

    expect(permisos.guardados[0]?.updatedAt).toBeNull();
  });

  it('[identidad-usuario] rechaza un permiso inexistente', async () => {
    await expect(
      new UpdatePermisoUseCase(new PermisoRepositoryFalso()).execute(99, {}),
    ).rejects.toMatchObject({ codigo: 'PERMISO_NO_ENCONTRADO' });
  });
});

describe('nombres requeridos de gestión del MVP', () => {
  it.each([
    'plan:consultar',
    'entrenamiento:crear',
    'entrenamiento:consultar',
    'plan:crear',
    'plan:editar',
    'plan:eliminar',
    'alumno:crear',
    'alumno:consultar',
    'alumno:editar',
    'alumno:eliminar',
    'alumno:asignar',
    'alumno:reactivar',
    'profesor:crear',
    'profesor:consultar',
    'profesor:editar',
    'profesor:eliminar',
    'ejercicio:crear',
    'ejercicio:consultar',
    'ejercicio:editar',
    'ejercicio:eliminar',
    'categoria-ejercicio:crear',
    'categoria-ejercicio:consultar',
    'categoria-ejercicio:editar',
    'categoria-ejercicio:eliminar',
    'material:crear',
    'material:consultar',
    'material:editar',
    'material:eliminar',
    'unidad:crear',
    'unidad:consultar',
    'unidad:editar',
    'unidad:eliminar',
    'objetivo-plan:crear',
    'objetivo-plan:consultar',
    'objetivo-plan:editar',
    'objetivo-plan:eliminar',
  ])('protege el nombre %s y permite editar su descripción', async (nombre) => {
    const permisos = new PermisoRepositoryFalso();
    const permiso = permisoGuardado(nombre);
    permisos.precargar(permiso);
    await expect(
      new UpdatePermisoUseCase(permisos).execute(
        1,
        { nombre: 'otro:crear' },
        3,
      ),
    ).rejects.toMatchObject({ codigo: 'NOMBRE_REQUERIDO' });
    expect(permiso.nombre).toBe(nombre);
    expect(permiso.updatedAt).toBeNull();
    expect(permiso.updatedById).toBeNull();
    const actualizado = await new UpdatePermisoUseCase(permisos).execute(
      1,
      { descripcion: 'Descripción actualizada' },
      3,
    );
    expect(actualizado.nombre).toBe(nombre);
    expect(actualizado.descripcion).toBe('Descripción actualizada');
    const guardado = await permisos.findById(actualizado.id);
    expect(guardado?.updatedAt).toBeInstanceOf(Date);
    expect(guardado?.updatedById).toBe(3);
    expect(guardado?.createdAt).toEqual(new Date('2026-01-01T10:00:00.000Z'));
  });
});
