import { describe, expect, it } from 'vitest';
import { inicioSemanaProxima } from './semana-proxima.js';

describe('inicioSemanaProxima', () => {
  it('[RN-40] lunes → la semana próxima arranca 7 días después', () => {
    expect(inicioSemanaProxima('2026-03-02')).toEqual({
      desde: '2026-03-09',
      hasta: '2026-03-15',
    });
  });

  it('[RN-40] domingo → la semana próxima arranca al día siguiente', () => {
    expect(inicioSemanaProxima('2026-03-08')).toEqual({
      desde: '2026-03-09',
      hasta: '2026-03-15',
    });
  });

  it('[RN-40] sábado → la semana próxima arranca 2 días después', () => {
    expect(inicioSemanaProxima('2026-03-07')).toEqual({
      desde: '2026-03-09',
      hasta: '2026-03-15',
    });
  });

  it('[RN-40] miércoles → la semana próxima arranca 4 días después', () => {
    expect(inicioSemanaProxima('2026-03-04')).toEqual({
      desde: '2026-03-09',
      hasta: '2026-03-15',
    });
  });

  it('[RN-40] cruza el cambio de mes (31-dic → 4-ene)', () => {
    expect(inicioSemanaProxima('2026-12-31')).toEqual({
      desde: '2027-01-04',
      hasta: '2027-01-10',
    });
  });

  it('[RN-40] cruza el cambio de año (sábado 3-ene → lunes 5-ene)', () => {
    expect(inicioSemanaProxima('2026-01-03')).toEqual({
      desde: '2026-01-05',
      hasta: '2026-01-11',
    });
  });
});
