import { describe, expect, it } from 'vitest';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from './profesor.entity.js';

const alta = new Date('2026-01-01T10:00:00.000Z');

function crearUsuario(email: string): Usuario {
  const rol = Rol.crear({ nombre: 'Profesor' });

  return Usuario.crear({
    email,
    passwordHash: 'hash-argon2id',
    rol,
  });
}

function crearProfesor(): Profesor {
  return Object.assign(
    Profesor.crear({
      nombre: 'Ana Profesora',
      fechaNacimiento: '1985-05-04',
      numeroDocumento: '30111222',
      numeroTelefono: '1144445555',
      fechaIngreso: alta,
      usuario: crearUsuario('ana-baja-profesor@gym.com'),
    }),
    { id: 10 },
  );
}

describe('Baja de Profesor (HU 21)', () => {
  it('[PROF-BAJA-01] [HU-21] la baja pasa a inactivo y conserva identidad y datos personales', () => {
    const profesor = crearProfesor();
    const usuario = profesor.usuario;

    profesor.darDeBaja();

    expect(profesor.estaActivo()).toBe(false);
    expect(profesor.activo).toBe(false);
    expect(profesor.id).toBe(10);
    expect(profesor.nombre).toBe('Ana Profesora');
    expect(profesor.fechaNacimiento).toBe('1985-05-04');
    expect(profesor.numeroDocumento).toBe('30111222');
    expect(profesor.numeroTelefono).toBe('1144445555');
    expect(profesor.fechaIngreso).toBe(alta);
    expect(profesor.usuario).toBe(usuario);
    expect(profesor.deletedAt).toBeNull();
    expect(profesor.updatedAt).toBeNull();
  });

  it('[PROF-BAJA-03] [HU-21] rechaza una segunda baja del mismo profesor', () => {
    const profesor = crearProfesor();
    profesor.darDeBaja();

    expect(() => profesor.darDeBaja()).toThrow(ErrorSemantico);
  });
});
