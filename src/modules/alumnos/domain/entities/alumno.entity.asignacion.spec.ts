import { describe, expect, it } from 'vitest';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { Alumno } from './alumno.entity.js';

const alta = new Date('2026-01-01T10:00:00.000Z');
let secuencia = 0;

function crearUsuario(email: string): Usuario {
  return Usuario.crear({
    email,
    passwordHash: 'hash-argon2id',
    rol: Rol.crear({ nombre: 'Alumno' }),
  });
}

function crearProfesor(): Profesor {
  secuencia += 1;
  const profesor = Profesor.crear({
    nombre: `Profesor ${secuencia}`,
    fechaNacimiento: '1985-05-04',
    numeroDocumento: `3011${secuencia.toString().padStart(4, '0')}`,
    numeroTelefono: '1144445555',
    fechaIngreso: alta,
    usuario: crearUsuario(`profesor-${secuencia}@gym.test`),
  });
  profesor.id = secuencia;
  return profesor;
}

function crearAlumno(profesorAsignado: Profesor | null = null): Alumno {
  secuencia += 1;
  const alumno = Alumno.crear({
    nombre: `Alumno ${secuencia}`,
    fechaNacimiento: '2000-03-15',
    numeroDocumento: `0012${secuencia.toString().padStart(4, '0')}`,
    numeroTelefono: '1155556666',
    fechaIngreso: alta,
    usuario: crearUsuario(`alumno-${secuencia}@gym.test`),
    profesorAsignado,
  });
  alumno.id = secuencia;
  return alumno;
}

describe('Alumno.asignarProfesor', () => {
  it.each([
    ['sin profesor previo', false],
    ['con otro profesor activo', true],
  ])(
    '[ALUM-ASIG-01] [HU-23] [RN-26] asigna un profesor activo al alumno %s',
    (_caso, conProfesorPrevio) => {
      const anterior = conProfesorPrevio ? crearProfesor() : null;
      const alumno = crearAlumno(anterior);
      const destino = crearProfesor();

      alumno.asignarProfesor(destino);

      expect(alumno.profesorAsignado).toBe(destino);
      expect(alumno.profesorAsignadoId).toBe(destino.id);
      expect(alumno.estaActivo()).toBe(true);
    },
  );

  it.each([
    ['alumno de baja y profesor activo', false, true, 'ALUMNO_INACTIVO'],
    ['alumno activo y profesor de baja', true, false, 'PROFESOR_INACTIVO'],
    ['ambos de baja', false, false, 'ALUMNO_INACTIVO'],
  ] as const)(
    '[ALUM-ASIG-02] [HU-23] [RN-26] rechaza la asignación con %s',
    (_caso, alumnoActivo, profesorActivo, codigo) => {
      const anterior = crearProfesor();
      const destino = crearProfesor();
      const alumno = crearAlumno(anterior);
      if (!alumnoActivo) alumno.darDeBaja();
      if (!profesorActivo) destino.darDeBaja();

      expect(() => alumno.asignarProfesor(destino)).toThrow(
        expect.objectContaining({ codigo }),
      );
      expect(alumno.profesorAsignado).toBe(anterior);
      expect(alumno.profesorAsignadoId).toBe(anterior.id);
    },
  );

  it('[ALUM-ASIG-02] [HU-23] [RN-26] rechaza la repetición del mismo profesor cuando el perfil está inactivo', () => {
    const profesorInactivo = crearProfesor();
    const alumnoActivo = crearAlumno(profesorInactivo);
    profesorInactivo.darDeBaja();

    expect(() => alumnoActivo.asignarProfesor(profesorInactivo)).toThrow(
      expect.objectContaining({ codigo: 'PROFESOR_INACTIVO' }),
    );
    expect(alumnoActivo.profesorAsignadoId).toBe(profesorInactivo.id);

    const profesorActivo = crearProfesor();
    const alumnoInactivo = crearAlumno(profesorActivo);
    alumnoInactivo.darDeBaja();

    expect(() => alumnoInactivo.asignarProfesor(profesorActivo)).toThrow(
      expect.objectContaining({ codigo: 'ALUMNO_INACTIVO' }),
    );
    expect(alumnoInactivo.profesorAsignadoId).toBe(profesorActivo.id);
  });
});
