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
      usuario: crearUsuario('ana-casos-reactivacion@gym.com'),
    }),
    { id: 10 },
  );
}

function crearAlumno(profesorAsignado: Profesor | null): Alumno {
  return Object.assign(
    Alumno.crear({
      nombre: 'Juan Perez',
      fechaNacimiento: '2000-03-15',
      numeroDocumento: '00123456',
      numeroTelefono: '1155556666',
      fechaIngreso: alta,
      usuario: crearUsuario('juan-casos-reactivacion@gym.com'),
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

describe('Reactivar alumno — casos de prueba de dominio', () => {
  it.each([
    ['un profesor asignado activo', 'activo', true],
    ['un profesor asignado inactivo', 'inactivo', false],
    ['sin profesor asignado', 'sin', null],
  ])(
    '[ALUM-REACT-01] [HU-24] [RN-31] [RN-30] reactiva con %s y conserva identidad y datos personales',
    (_situacion, estado, conserva) => {
      const profesor = estado === 'sin' ? null : crearProfesor();
      const alumno = crearAlumno(profesor);
      const datos = {
        nombre: alumno.nombre,
        fechaNacimiento: alumno.fechaNacimiento,
        numeroDocumento: alumno.numeroDocumento,
        numeroTelefono: alumno.numeroTelefono,
        fechaIngreso: alumno.fechaIngreso,
        usuario: alumno.usuario,
      };
      if (profesor !== null && estado === 'inactivo') {
        profesor.darDeBaja();
        Object.assign(profesor, {
          deletedAt: baja,
          deletedById: 7,
          updatedAt: baja,
          updatedById: 7,
        });
      }
      darDeBaja(alumno);

      alumno.reactivar();

      expect(alumno.estaActivo()).toBe(true);
      if (conserva === true) {
        expect(alumno.profesorAsignado).toBe(profesor);
        expect(alumno.profesorAsignadoId).toBe(profesor?.id);
      } else {
        expect(alumno.profesorAsignado).toBeNull();
        expect(alumno.profesorAsignadoId).toBeNull();
      }
      expect(alumno).toMatchObject(datos);
      expect(alumno.id).toBe(20);
    },
  );

  it('[ALUM-REACT-02] [HU-24] rechaza la reactivación de un alumno activo sin modificar estado ni asignación', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno(profesor);

    expect(() => alumno.reactivar()).toThrow(ErrorSemantico);
    expect(() => alumno.reactivar()).toThrow(
      expect.objectContaining({ codigo: 'ALUMNO_ACTIVO' }),
    );

    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(alumno.profesorAsignadoId).toBe(profesor.id);
    expect(alumno.deletedAt).toBeNull();
    expect(alumno.deletedById).toBeNull();
    expect(alumno.updatedAt).toBeNull();
    expect(alumno.updatedById).toBeNull();
  });
});
