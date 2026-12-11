import { describe, expect, it } from 'vitest';
import { normalizarFechaHora } from './normalizar-fecha-hora.helper.js';

describe('normalizarFechaHora', () => {
  it.each([
    ['extendida', '2026-12-09T18:00:00Z', '2026-12-09T18:00:00Z'],
    ['básica', '20261209T180000Z', '2026-12-09T18:00:00Z'],
    ['sin segundos', '2026-12-09T18:00Z', '2026-12-09T18:00:00Z'],
    [
      'offset sin dos puntos',
      '2026-12-09T18:00:00-0300',
      '2026-12-09T18:00:00-03:00',
    ],
    [
      'offset sin minutos',
      '2026-12-09T18:00:00+05',
      '2026-12-09T18:00:00+05:00',
    ],
    [
      'fracción con coma',
      '2026-12-09T18:00:00,125Z',
      '2026-12-09T18:00:00.125Z',
    ],
  ])('normaliza la forma %s', (_nombre, entrada, esperado) => {
    expect(normalizarFechaHora(entrada)).toBe(esperado);
  });

  it.each([
    ['instante sin zona', '2026-12-09T18:00:00'],
    ['fecha de calendario', '2026-12-09'],
    ['texto ajeno', 'mañana'],
    ['zona duplicada', '2026-12-09T18:00:00+03:00Z'],
  ])('conserva sin cambios un valor con %s', (_nombre, entrada) => {
    expect(normalizarFechaHora(entrada)).toBe(entrada);
  });

  it.each([
    [null],
    [undefined],
    [12345],
    [{ instante: '2026-12-09T18:00:00Z' }],
  ])('conserva el valor no textual %s', (entrada) => {
    expect(normalizarFechaHora(entrada)).toBe(entrada);
  });
});
