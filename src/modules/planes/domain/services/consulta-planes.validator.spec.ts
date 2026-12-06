import { describe, expect, it } from 'vitest';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { ConsultaPlanesValidator } from './consulta-planes.validator.js';

const validator = new ConsultaPlanesValidator();

function alumno(id: number, profesorId: number | null): Alumno {
  return Object.assign(new Alumno(), {
    id,
    profesorAsignado: profesorId === null ? null : { id: profesorId },
  });
}

describe('ConsultaPlanesValidator', () => {
  it('[RN-28] permite al alumno titular consultar su propio plan', () => {
    const actor: ActorConPerfil = { tipo: 'alumno', id: 20 };

    expect(() =>
      validator.asegurarPuedeConsultar(actor, alumno(20, null)),
    ).not.toThrow();
  });

  it('rechaza al alumno que consulta el plan de otro', () => {
    const actor: ActorConPerfil = { tipo: 'alumno', id: 20 };

    expect(() =>
      validator.asegurarPuedeConsultar(actor, alumno(21, 10)),
    ).toThrowError(
      expect.objectContaining({ codigo: 'ALUMNO_AJENO', categoria: 'prohibido' }),
    );
  });

  it('permite al profesor consultar un alumno asignado', () => {
    const actor: ActorConPerfil = { tipo: 'profesor', id: 10 };

    expect(() =>
      validator.asegurarPuedeConsultar(actor, alumno(20, 10)),
    ).not.toThrow();
  });

  it('rechaza al profesor que consulta un alumno no asignado', () => {
    const actor: ActorConPerfil = { tipo: 'profesor', id: 10 };

    expect(() =>
      validator.asegurarPuedeConsultar(actor, alumno(20, 11)),
    ).toThrowError(
      expect.objectContaining({
        codigo: 'ALUMNO_NO_ASIGNADO',
        categoria: 'prohibido',
      }),
    );
  });
});
