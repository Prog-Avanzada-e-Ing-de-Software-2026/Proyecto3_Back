import { describe, expect, it } from 'vitest';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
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
  return Profesor.crear({
    nombre: 'Ana Profesora',
    fechaNacimiento: '1985-05-04',
    numeroDocumento: '30111222',
    numeroTelefono: '1144445555',
    fechaIngreso: alta,
    usuario: crearUsuario('ana@gym.com'),
  });
}

function crearAlumno(
  overrides: Partial<Parameters<typeof Alumno.crear>[0]> = {},
): Alumno {
  return Alumno.crear({
    nombre: 'Juan Perez',
    fechaNacimiento: '2000-03-15',
    numeroDocumento: '00123456',
    numeroTelefono: '1155556666',
    fechaIngreso: alta,
    usuario: crearUsuario('juan@gym.com'),
    ...overrides,
  });
}

describe('Alumno', () => {
  it('[ENTR-REG-01] [RN-28] permite entrenar al alumno activo sin profesor asignado', () => {
    const alumno = crearAlumno();

    expect(alumno.profesorAsignado).toBeNull();
    expect(alumno.puedeRegistrarEntrenamiento()).toBe(true);
  });

  it('[ENTR-REG-02] [RN-34] impide entrenar tras la baja del perfil', () => {
    const alumno = crearAlumno();

    alumno.darDeBaja();

    expect(alumno.puedeRegistrarEntrenamiento()).toBe(false);
  });

  it('determina la elegibilidad de dominio por el estado activo del alumno', () => {
    const alumno = crearAlumno();
    alumno.deletedAt = alta;

    expect(alumno.puedeRegistrarEntrenamiento()).toBe(true);
  });

  it('[alumno] rechaza los campos obligatorios vacios', () => {
    expect(() => crearAlumno({ nombre: '  ' })).toThrow(ErrorSemantico);
    expect(() => crearAlumno({ numeroDocumento: '  ' })).toThrow(
      ErrorSemantico,
    );
    expect(() => crearAlumno({ numeroTelefono: '  ' })).toThrow(ErrorSemantico);
    expect(() =>
      crearAlumno({ usuario: undefined as unknown as Usuario }),
    ).toThrow(ErrorSemantico);
  });

  it('[alumno] rechaza una fecha de nacimiento con formato invalido', () => {
    expect(() => crearAlumno({ fechaNacimiento: '2000-3-5' })).toThrow(
      ErrorSemantico,
    );
    expect(() => crearAlumno({ fechaNacimiento: '2000-02-30' })).toThrow(
      ErrorSemantico,
    );
  });

  it('[alumno][RN-33] conserva los ceros a la izquierda del numero de documento', () => {
    expect(crearAlumno({ numeroDocumento: '00123456' }).numeroDocumento).toBe(
      '00123456',
    );
  });

  it('[RN-26] rechaza asignar al alta un profesor que no está activo', () => {
    const profesor = crearProfesor();
    profesor.darDeBaja();

    expect(() => crearAlumno({ profesorAsignado: profesor })).toThrow(
      expect.objectContaining({ codigo: 'PROFESOR_INACTIVO' }),
    );
  });

  it('[RN-26] no cambia la asignación de un alumno dado de baja', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno({ profesorAsignado: profesor });
    alumno.darDeBaja();

    expect(() => alumno.asignarProfesor(crearProfesor())).toThrow(
      expect.objectContaining({ codigo: 'ALUMNO_INACTIVO' }),
    );
    expect(alumno.profesorAsignado).toBe(profesor);
  });

  it('[alumno] un alumno sin profesor asignado es valido', () => {
    const alumno = crearAlumno();

    expect(alumno.profesorAsignado).toBeNull();
    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.activo).toBe(true);
  });

  it('[alumno] expone el identificador de sus referencias sin persistirlo aparte', () => {
    const alumno = crearAlumno();

    expect(alumno.usuarioId).toBe(alumno.usuario.id);
    expect(alumno.profesorAsignadoId).toBeNull();
  });

  it('[alumno] la baja solo cambia el estado activo y no escribe auditoría', () => {
    const alumno = crearAlumno();

    alumno.darDeBaja();

    expect(alumno.estaActivo()).toBe(false);
    expect(alumno.activo).toBe(false);
    expect(alumno.deletedAt).toBeNull();
    expect(alumno.deletedById).toBeNull();
    expect(alumno.updatedAt).toBeNull();
    expect(alumno.updatedById).toBeNull();
  });

  it('[alumno] rechaza dar de baja dos veces', () => {
    const alumno = crearAlumno();
    alumno.darDeBaja();

    expect(() => alumno.darDeBaja()).toThrow(ErrorSemantico);
  });

  it('[alumno][RN-30] la reactivacion conserva el resto del registro', () => {
    const profesor = crearProfesor();
    const alumno = crearAlumno({ profesorAsignado: profesor });
    alumno.darDeBaja();

    alumno.reactivar();

    expect(alumno.estaActivo()).toBe(true);
    expect(alumno.activo).toBe(true);
    expect(alumno.profesorAsignado).toBe(profesor);
    expect(alumno.nombre).toBe('Juan Perez');
  });

  it('[alumno] rechaza reactivar un alumno activo', () => {
    const alumno = crearAlumno();

    expect(() => alumno.reactivar()).toThrow(ErrorSemantico);
  });
});

describe('Alumno.elegibilidadParaPlan', () => {
  const profesor = (id: number) => Object.assign(crearProfesor(), { id });

  it('[RN-10] permite el plan cuando está activo y asignado al profesor', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });
    expect(alumno.elegibilidadParaPlan(10)).toBe('ok');
  });

  it('[RN-10] rechaza cuando el alumno está dado de baja', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });
    alumno.darDeBaja();
    expect(alumno.elegibilidadParaPlan(10)).toBe('no_activo');
  });

  it('[RN-10] rechaza cuando el alumno está asignado a otro profesor', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });
    expect(alumno.elegibilidadParaPlan(11)).toBe('no_asignado');
  });
});

describe('[SEG-COM-01] Alumno.puedeSerConsultadoPor', () => {
  const profesor = (id: number) => Object.assign(crearProfesor(), { id });
  const actor = (tipo: ActorConPerfil['tipo'], id: number): ActorConPerfil => ({
    tipo,
    id,
  });
  const alumno = (id: number, profesorId: number) =>
    Object.assign(crearAlumno({ profesorAsignado: profesor(profesorId) }), {
      id,
    });

  it('[RN-35] permite al alumno titular', () => {
    expect(alumno(20, 10).puedeSerConsultadoPor(actor('alumno', 20))).toBe(
      true,
    );
  });

  it('[RN-35] permite al profesor asignado', () => {
    expect(alumno(20, 10).puedeSerConsultadoPor(actor('profesor', 10))).toBe(
      true,
    );
  });

  it('[RN-35] rechaza a otro alumno y a un profesor no asignado', () => {
    const sujeto = alumno(20, 10);
    expect(sujeto.puedeSerConsultadoPor(actor('alumno', 99))).toBe(false);
    expect(sujeto.puedeSerConsultadoPor(actor('profesor', 11))).toBe(false);
  });
});

describe('Alumno.puedeAlterarPlan', () => {
  const profesor = (id: number) => Object.assign(crearProfesor(), { id });

  it('[RN-12] permite al profesor asignado alterar el plan', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });

    expect(alumno.puedeAlterarPlan(profesor(10))).toBe(true);
  });

  it('[RN-12] rechaza a un profesor que no es el asignado', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });

    expect(alumno.puedeAlterarPlan(profesor(11))).toBe(false);
  });

  it('[RN-12] rechaza a cualquier profesor cuando el alumno no tiene profesor asignado', () => {
    const alumno = crearAlumno();

    expect(alumno.puedeAlterarPlan(profesor(10))).toBe(false);
  });

  it('[RN-12] conserva la autorización aunque el alumno esté inactivo', () => {
    const alumno = crearAlumno({ profesorAsignado: profesor(10) });
    alumno.darDeBaja();

    expect(alumno.puedeAlterarPlan(profesor(10))).toBe(true);
  });
});
