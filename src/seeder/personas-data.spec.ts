import { describe, expect, it } from 'vitest';
import { PROFESORES, ALUMNOS } from './data/personas.js';

describe('datos ficticios de personas', () => {
  it('[RN-25] define tres profesores y diez alumnos con documentos y correos únicos', () => {
    expect(PROFESORES).toHaveLength(3);
    expect(ALUMNOS).toHaveLength(10);
    const personas = [...PROFESORES, ...ALUMNOS];
    expect(new Set(personas.map((p) => p.email)).size).toBe(13);
    for (const grupo of [PROFESORES, ALUMNOS]) {
      expect(new Set(grupo.map((p) => p.numeroDocumento)).size).toBe(
        grupo.length,
      );
    }
    for (const persona of personas) {
      expect(persona.numeroDocumento).toMatch(/^\d{8}$/);
      expect(persona.email).toMatch(/@example\.test$/);
      expect(persona.nombre.trim()).not.toBe('');
      expect(persona.numeroTelefono).toMatch(/^\d+$/);
      expect(new Date(persona.fechaNacimiento).getTime()).not.toBeNaN();
      expect(new Date(persona.fechaIngreso).getTime()).not.toBeNaN();
    }
  });

  it('[RN-26] cada alumno referencia un profesor de la selección', () => {
    for (const alumno of ALUMNOS) {
      expect(PROFESORES.map((p) => p.numeroDocumento)).toContain(
        alumno.profesorDocumento,
      );
    }
  });
});
