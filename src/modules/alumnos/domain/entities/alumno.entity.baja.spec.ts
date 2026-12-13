import { describe, expect, it } from 'vitest';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Alumno } from './alumno.entity.js';

const alta = new Date('2026-01-01T10:00:00.000Z');

function crearUsuario(email: string): Usuario {
  const rol = Rol.crear({ nombre: 'Alumno' });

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
      usuario: crearUsuario('ana-baja@gym.com'),
    }),
    { id: 10 },
  );
}

function crearAlumno(profesorAsignado: Profesor | null = null): Alumno {
  return Object.assign(
    Alumno.crear({
      nombre: 'Juan Perez',
      fechaNacimiento: '2000-03-15',
      numeroDocumento: '00123456',
      numeroTelefono: '1155556666',
      fechaIngreso: alta,
      usuario: crearUsuario('juan-baja@gym.com'),
      profesorAsignado,
    }),
    { id: 20 },
  );
}

describe('Baja de Alumno (HU 20)', () => {
  it('[ALUM-BAJA-05] [HU-20] la baja pasa a inactivo y conserva identidad, datos y profesor asignado', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);
    const usuario = alumno.usuario;

    alumno.darDeBaja();

    expect(alumno.estaActivo()).toBe(false);
    expect(alumno.activo).toBe(false);
    expect(alumno.id).toBe(20);
    expect(alumno.nombre).toBe('Juan Perez');
    expect(alumno.fechaNacimiento).toBe('2000-03-15');
    expect(alumno.numeroDocumento).toBe('00123456');
    expect(alumno.numeroTelefono).toBe('1155556666');
    expect(alumno.fechaIngreso).toBe(alta);
    expect(alumno.usuario).toBe(usuario);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(alumno.deletedAt).toBeNull();
    expect(alumno.updatedAt).toBeNull();
  });

  it('[ALUM-BAJA-05] [HU-20] rechaza una segunda baja del mismo alumno', () => {
    const alumno = crearAlumno();
    alumno.darDeBaja();

    expect(() => alumno.darDeBaja()).toThrow(ErrorSemantico);
  });

  it('[PROF-BAJA-06] [HU-21] desasigna al alumno activo o inactivo sin cambiar su estado', () => {
    const profesor = crearProfesor();
    const activo = crearAlumno(profesor);
    const inactivo = crearAlumno(profesor);
    inactivo.darDeBaja();

    activo.desasignarProfesor();
    inactivo.desasignarProfesor();

    expect(activo.profesorAsignado).toBeNull();
    expect(activo.estaActivo()).toBe(true);
    expect(inactivo.profesorAsignado).toBeNull();
    expect(inactivo.estaActivo()).toBe(false);
    expect(inactivo.id).toBe(20);
  });

  it('[ALUM-BAJA-07] [HU-20] un alumno dado de baja no es elegible para un plan ni puede entrenar', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);

    alumno.darDeBaja();

    expect(alumno.elegibilidadParaPlan(profesor.id)).toBe('no_activo');
    expect(alumno.puedeRegistrarEntrenamiento()).toBe(false);
  });
});
