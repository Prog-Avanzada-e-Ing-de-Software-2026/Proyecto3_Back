import { describe, expect, it } from 'vitest';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Alumno } from './alumno.entity.js';

const alta = new Date('2026-01-01T10:00:00.000Z');
const baja = new Date('2026-02-01T10:00:00.000Z');

function crearUsuario(email: string): Usuario {
  return Usuario.crear({
    email,
    passwordHash: 'hash-argon2id',
    rol: Rol.crear({ nombre: 'Alumno' }),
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
      usuario: crearUsuario('ana-reactivacion@gym.com'),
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
      usuario: crearUsuario('juan-reactivacion@gym.com'),
      profesorAsignado,
    }),
    { id: 20 },
  );
}

function darDeBaja(alumno: Alumno): void {
  alumno.darDeBaja();
  Object.assign(alumno, {
    deletedAt: baja,
    deletedById: 7,
    updatedAt: baja,
    updatedById: 7,
  });
}

function darDeBajaProfesor(profesor: Profesor): void {
  profesor.darDeBaja();
  Object.assign(profesor, {
    deletedAt: baja,
    deletedById: 7,
    updatedAt: baja,
    updatedById: 7,
  });
}

describe('Reactivación de Alumno (HU 24)', () => {
  it('[HU-24] [RN-31] conserva el profesor asignado que sigue activo', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);
    darDeBaja(alumno);

    alumno.reactivar();

    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.profesorAsignadoId).toBe(profesor.id);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(profesor.estaActivo()).toBe(true);
  });

  it('[HU-24] [RN-31] deja sin profesor al alumno cuyo profesor está dado de baja', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);
    darDeBajaProfesor(profesor);
    darDeBaja(alumno);

    alumno.reactivar();

    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.profesorAsignadoId).toBeNull();
    expect(alumno.profesorAsignado).toBeNull();
    expect(profesor.deletedAt).toBe(baja);
    expect(profesor.deletedById).toBe(7);
  });

  it('[HU-24] [RN-31] mantiene sin profesor al alumno que no tenía asignación', () => {
    const alumno = crearAlumno(null);
    darDeBaja(alumno);

    alumno.reactivar();

    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.profesorAsignadoId).toBeNull();
  });

  it('[HU-24] rechaza un alumno activo sin cambiar su asignación', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);

    expect(() => alumno.reactivar()).toThrow(ErrorSemantico);
    expect(() => alumno.reactivar()).toThrow(
      expect.objectContaining({ codigo: 'ALUMNO_ACTIVO' }),
    );
    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(alumno.deletedAt).toBeNull();
    expect(alumno.updatedAt).toBeNull();
  });

  it('[HU-24] no escribe auditoría al reactivar', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);
    darDeBaja(alumno);

    alumno.reactivar();

    expect(alumno.deletedAt).toBe(baja);
    expect(alumno.deletedById).toBe(7);
    expect(alumno.updatedAt).toBe(baja);
    expect(alumno.updatedById).toBe(7);
  });
});
