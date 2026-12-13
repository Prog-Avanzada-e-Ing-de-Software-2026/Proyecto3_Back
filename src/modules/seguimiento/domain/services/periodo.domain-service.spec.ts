import { it, expect, vi, afterEach } from 'vitest';
import { PeriodoDomainService } from './periodo.domain-service.js';
afterEach(() => vi.useRealTimers());
it.each([
  ['SEG-ASIST-01', 1, '2026-12-11', '2026-11-11'],
  ['SEG-ASIST-01', 1, '2026-03-31', '2026-02-28'],
  ['SEG-ASIST-01', 1, '2024-03-31', '2024-02-29'],
  ['SEG-ASIST-01', 1, '2026-01-01', '2025-12-01'],
  ['SEG-EVO-01', 6, '2026-12-11', '2026-06-11'],
  ['SEG-EVO-01', 6, '2026-08-31', '2026-02-28'],
  ['SEG-EVO-01', 6, '2024-08-31', '2024-02-29'],
  ['SEG-EVO-01', 6, '2026-01-01', '2025-07-01'],
] as const)('[%s] resuelve %i meses desde %s', (_id, meses, hoy, desde) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(hoy + 'T18:00:00-03:00'));
  expect(PeriodoDomainService.resolver({}, meses)).toEqual({
    desde,
    hasta: hoy,
  });
});
