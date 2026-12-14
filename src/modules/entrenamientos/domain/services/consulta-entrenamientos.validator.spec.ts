import { describe, expect, it } from 'vitest';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { ConsultaEntrenamientosValidator } from './consulta-entrenamientos.validator.js';

describe('Autorización de consulta de entrenamientos', () => {
  const validator = new ConsultaEntrenamientosValidator();
  const titular = Object.assign(new Alumno(), {
    id: 3,
    profesorAsignado: Object.assign(new Profesor(), { id: 7 }),
  });

  it.each([
    { caso: 'con profesor', alumno: titular },
    { caso: 'sin profesor', alumno: Object.assign(new Alumno(), { id: 3 }) },
  ])('[ENTR-HIST-01] [RN-28] permite el acceso propio $caso', ({ alumno }) => {
    expect(() =>
      validator.asegurarPuedeConsultar({ tipo: 'alumno', id: 3 }, alumno),
    ).not.toThrow();
  });

  it('[ENTR-HIST-02] [RN-35] permite consultar al profesor asignado', () => {
    expect(() =>
      validator.asegurarPuedeConsultar({ tipo: 'profesor', id: 7 }, titular),
    ).not.toThrow();
  });

  it.each([
    { actor: { tipo: 'alumno', id: 7 }, alumno: titular, caso: 'otro alumno' },
    {
      actor: { tipo: 'profesor', id: 3 },
      alumno: titular,
      caso: 'otro profesor',
    },
    {
      actor: { tipo: 'profesor', id: 7 },
      alumno: Object.assign(new Alumno(), { id: 3 }),
      caso: 'profesor sin asignación',
    },
  ] as const)(
    '[ENTR-HIST-03] [RN-35] rechaza el acceso de $caso',
    ({ actor, alumno }) => {
      expect(() => validator.asegurarPuedeConsultar(actor, alumno)).toThrow(
        expect.objectContaining({
          codigo: 'ENTRENAMIENTO_AJENO',
          categoria: 'prohibido',
        }),
      );
    },
  );

  it('[RN-35] permite consultar un titular dado de baja a su profesor asignado', () => {
    const alumno = Object.assign(new Alumno(), {
      id: titular.id,
      profesorAsignado: titular.profesorAsignado,
    });
    alumno.darDeBaja();

    expect(() =>
      validator.asegurarPuedeConsultar({ tipo: 'profesor', id: 7 }, alumno),
    ).not.toThrow();
    expect(() =>
      validator.asegurarPuedeConsultar({ tipo: 'profesor', id: 8 }, alumno),
    ).toThrow(expect.objectContaining({ codigo: 'ENTRENAMIENTO_AJENO' }));
  });
});
