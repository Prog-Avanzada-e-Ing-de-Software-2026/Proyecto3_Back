import { describe, expect, it } from 'vitest';
import { fechaHoyArgentina } from './fecha-hoy-argentina.js';

describe('fechaHoyArgentina', () => {
  it('devuelve el día anterior cuando en Argentina todavía no pasó la medianoche', () => {
    // 02:30 UTC del 5 de enero son las 23:30 del 4 en Argentina (UTC-3).
    expect(fechaHoyArgentina(new Date('2026-01-05T02:30:00Z'))).toBe(
      '2026-01-04',
    );
  });

  it('devuelve el día nuevo cuando en Argentina ya pasó la medianoche', () => {
    // 03:30 UTC del 5 de enero son las 00:30 del 5 en Argentina (UTC-3).
    expect(fechaHoyArgentina(new Date('2026-01-05T03:30:00Z'))).toBe(
      '2026-01-05',
    );
  });

  it('formatea siempre como YYYY-MM-DD', () => {
    expect(fechaHoyArgentina(new Date('2026-12-31T15:00:00Z'))).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });
});
