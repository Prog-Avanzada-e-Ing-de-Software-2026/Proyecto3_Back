import { describe, expect, it } from 'vitest';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Alumno } from './alumno.entity.js';

const alta = new Date('2026-01-01T10:00:00.000Z');

function crearUsuario(email: string): Usuario {
  return Usuario.crear({
    email,
    passwordHash: 'hash-argon2id',
    rol: Rol.crear({ nombre: 'Alumno' }),
  });
}

function crearProfesor(): Profesor {
  return Profesor.crear({
    nombre: 'Ana Profesora',
    fechaNacimiento: '1985-05-04',
    numeroDocumento: '30111222',
    numeroTelefono: '1144445555',
    fechaIngreso: alta,
    usuario: crearUsuario('ana-modificacion@gym.com'),
  });
}

function crearAlumno(): Alumno {
  return Alumno.crear({
    nombre: 'Juan Perez',
    fechaNacimiento: '2000-03-15',
    numeroDocumento: '00123456',
    numeroTelefono: '1155556666',
    fechaIngreso: alta,
    observaciones: 'Observación original',
    profesorAsignado: crearProfesor(),
    usuario: crearUsuario('juan-modificacion@gym.com'),
  });
}

const datosValidos = {
  nombre: 'Juan Pablo Pérez',
  fechaNacimiento: '2000-04-16',
  numeroDocumento: '00999999',
  numeroTelefono: '1166667777',
  fechaIngreso: new Date('2026-12-02T10:00:00.000Z'),
  observaciones: 'Nueva observación',
};

describe('Alumno.modificarDatos', () => {
  it('[ALUM-MOD-02] [HU-18] modifica solo los datos personales y conserva profesor, usuario y estado', () => {
    const alumno = crearAlumno();
    const profesor = alumno.profesorAsignado;
    const usuario = alumno.usuario;

    alumno.modificarDatos(datosValidos);

    expect(alumno).toMatchObject(datosValidos);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(alumno.usuario).toBe(usuario);
    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.deletedAt).toBeNull();
    expect(alumno.updatedAt).toBeNull();
  });

  it.each([
    ['nombre en blanco', { nombre: '   ' }],
    ['documento vacío', { numeroDocumento: '   ' }],
    ['teléfono vacío', { numeroTelefono: '   ' }],
    ['fecha de nacimiento inexistente', { fechaNacimiento: '2000-02-30' }],
    ['fecha de ingreso inválida', { fechaIngreso: new Date('invalid') }],
  ] as const)(
    '[ALUM-MOD-04] [HU-18] rechaza %s y conserva los datos originales',
    (_nombre, cambio) => {
      const alumno = crearAlumno();
      const antes = {
        nombre: alumno.nombre,
        fechaNacimiento: alumno.fechaNacimiento,
        numeroDocumento: alumno.numeroDocumento,
        numeroTelefono: alumno.numeroTelefono,
        fechaIngreso: alumno.fechaIngreso,
        observaciones: alumno.observaciones,
      };

      expect(() =>
        alumno.modificarDatos({ ...datosValidos, ...cambio }),
      ).toThrow(ErrorSemantico);
      expect({
        nombre: alumno.nombre,
        fechaNacimiento: alumno.fechaNacimiento,
        numeroDocumento: alumno.numeroDocumento,
        numeroTelefono: alumno.numeroTelefono,
        fechaIngreso: alumno.fechaIngreso,
        observaciones: alumno.observaciones,
      }).toEqual(antes);
    },
  );

  it('[ALUM-MOD-10] [HU-18] conserva las observaciones omitidas y permite actualizarlas o eliminarlas', () => {
    const alumno = crearAlumno();

    alumno.modificarDatos({ ...datosValidos, observaciones: undefined });
    expect(alumno.observaciones).toBe('Observación original');

    alumno.modificarDatos({ ...datosValidos, observaciones: 'Actualizada' });
    expect(alumno.observaciones).toBe('Actualizada');

    alumno.modificarDatos({ ...datosValidos, observaciones: null });
    expect(alumno.observaciones).toBeNull();
  });
});
