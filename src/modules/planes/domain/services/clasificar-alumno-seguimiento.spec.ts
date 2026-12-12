import { describe, expect, it } from 'vitest';
import { clasificarAlumnoSeguimiento } from './clasificar-alumno-seguimiento.js';
import type { EntradaClasificacionSeguimiento } from '../interfaces/clasificacion-seguimiento.interface.js';

function entrada(
  overrides: Partial<EntradaClasificacionSeguimiento> = {},
): EntradaClasificacionSeguimiento {
  return {
    fechaFinVigente: null,
    fechaInicioSiguientePlan: null,
    ...overrides,
  };
}

describe('clasificarAlumnoSeguimiento', () => {
  it('[RN-08] sin plan vigente → sin_plan con fechaFin null, aunque tenga plan futuro', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({ fechaFinVigente: null, fechaInicioSiguientePlan: '2026-04-01' }),
      '2026-03-15',
    );
    expect(resultado).toEqual({ estado: 'sin_plan', fechaFin: null });
  });

  it('[RN-08] plan vigente por terminar dentro de fechaLimite → por_terminar con su fechaFin', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({ fechaFinVigente: '2026-03-10' }),
      '2026-03-15',
    );
    expect(resultado).toEqual({ estado: 'por_terminar', fechaFin: '2026-03-10' });
  });

  it('[RN-08] plan vigente fuera de rango (fechaFin > fechaLimite) → null', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({ fechaFinVigente: '2026-04-01' }),
      '2026-03-15',
    );
    expect(resultado).toBeNull();
  });

  it('[RN-40] plan por terminar con plan posterior en la semana próxima → null (excluido)', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({
        fechaFinVigente: '2026-03-08',
        fechaInicioSiguientePlan: '2026-03-10',
      }),
      '2026-03-15',
    );
    expect(resultado).toBeNull();
  });

  it('[RN-40] plan por terminar con plan posterior fuera de la semana próxima → por_terminar', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({
        fechaFinVigente: '2026-03-08',
        fechaInicioSiguientePlan: '2026-03-20',
      }),
      '2026-03-15',
    );
    expect(resultado).toEqual({ estado: 'por_terminar', fechaFin: '2026-03-08' });
  });

  it('[RN-08] plan vigente que termina exactamente en fechaLimite → por_terminar', () => {
    const resultado = clasificarAlumnoSeguimiento(
      entrada({ fechaFinVigente: '2026-03-15' }),
      '2026-03-15',
    );
    expect(resultado).toEqual({ estado: 'por_terminar', fechaFin: '2026-03-15' });
  });
});
