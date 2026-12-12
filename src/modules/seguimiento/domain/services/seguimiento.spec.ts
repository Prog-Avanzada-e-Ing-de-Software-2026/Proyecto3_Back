import { expect, it } from 'vitest';
import { PeriodoDomainService } from './periodo.domain-service.js';
import { AsistenciasDomainService } from './asistencias.domain-service.js';
import { EvolucionDomainService } from './evolucion.domain-service.js';
import { MejorSerieDomainService } from './mejor-serie.domain-service.js';

const periodo = { desde: '2026-01-04', hasta: '2026-02-01' };

function serie(id: number, dia: number, peso: number | null, cantidad = 5) {
  return {
    serieId: id,
    entrenamientoId: dia,
    fecha: new Date(Date.UTC(2026, 0, dia, 12)),
    cantidad,
    peso,
  };
}

it('[HU 11, HU 13] ajusta fin de mes, años bisiestos y extremos independientes', () => {
  expect(PeriodoDomainService.resolver({}, 6, '2024-08-31')).toEqual({
    desde: '2024-02-29',
    hasta: '2024-08-31',
  });
  expect(
    PeriodoDomainService.resolver({ hasta: '2026-03-10' }, 1, '2026-03-31'),
  ).toEqual({
    desde: '2026-02-28',
    hasta: '2026-03-10',
  });
  expect(() =>
    PeriodoDomainService.resolver({ desde: '2026-01-02' }, 1, '2026-01-01'),
  ).toThrow('La fecha hasta debe ser igual o posterior a la fecha desde.');
  expect(
    PeriodoDomainService.resolver({ desde: '2026-01-01' }, 6, '2026-05-01'),
  ).toEqual({
    desde: '2026-01-01',
    hasta: '2026-05-01',
  });
});

it('[HU 11, RN-40] cuenta dos entrenamientos del domingo argentino y conserva los ceros', () => {
  const fechas = [
    new Date('2026-01-04T11:00Z'),
    new Date('2026-01-05T02:59Z'),
    new Date('2026-01-05T03:00Z'),
  ];
  expect(AsistenciasDomainService.calcular(fechas, periodo, 'ninguno')).toEqual(
    { fechas },
  );
  const semanas = AsistenciasDomainService.calcular(
    fechas,
    periodo,
    'semana',
  ).agrupacion!;
  expect(semanas[0]).toEqual({
    desde: '2026-01-04',
    hasta: '2026-01-04',
    cantidad: 2,
  });
  expect(semanas.map((s) => s.cantidad)).toEqual([2, 1, 0, 0, 0]);
  expect(
    AsistenciasDomainService.calcular(fechas, periodo, 'mes').agrupacion,
  ).toEqual([
    { desde: '2026-01-04', hasta: '2026-01-31', cantidad: 3 },
    { desde: '2026-02-01', hasta: '2026-02-01', cantidad: 0 },
  ]);
});

it('[RN-41] prioriza peso, cantidad y antigüedad', () => {
  const ganadora = serie(3, 5, 65, 6);
  expect(
    MejorSerieDomainService.seleccionar([
      serie(5, 6, 65, 6),
      serie(1, 4, null, 20),
      serie(2, 4, 65),
      serie(4, 5, 65, 6),
      ganadora,
    ]),
  ).toBe(ganadora);
  expect(
    MejorSerieDomainService.seleccionar([
      serie(1, 4, 0, 10),
      serie(2, 5, null, 12),
    ])?.serieId,
  ).toBe(2);
  expect(MejorSerieDomainService.seleccionar([])).toBeNull();
  expect(
    MejorSerieDomainService.seleccionar([
      serie(1, 5, 0, 8),
      serie(2, 6, null, 8),
    ])?.serieId,
  ).toBe(1);
});

it.each(['ninguno', 'semana', 'mes'] as const)(
  '[HU 13, RN-42] conserva los extremos al agrupar por %s',
  (modo) => {
    const sesiones = [
      serie(1, 5, 60.2, 8),
      serie(2, 9, 50),
      serie(3, 9, 70),
      serie(4, 12, 65.1, 7),
    ];
    const resultado = EvolucionDomainService.calcular(sesiones, modo, periodo);
    expect(resultado.series.map((s) => s.peso)).toEqual(
      { ninguno: [60.2, 70, 65.1], semana: [70, 65.1], mes: [70] }[modo],
    );
    expect(resultado.primera?.fecha).toEqual(sesiones[0].fecha);
    expect(resultado.ultima?.fecha).toEqual(sesiones[3].fecha);
  },
);

it('[HU 13] distingue ausencia de sesiones, una sesión y peso ausente', () => {
  expect(EvolucionDomainService.calcular([], 'mes', periodo)).toEqual({
    series: [],
    primera: null,
    ultima: null,
  });
  const unica = serie(1, 1, null);
  const resultado = EvolucionDomainService.calcular([unica], 'semana', {
    desde: '2026-01-01',
    hasta: '2026-01-03',
  });
  expect(resultado.primera).toEqual(resultado.ultima);
  expect(resultado.series[0].intervalo).toEqual({
    desde: '2026-01-01',
    hasta: '2026-01-03',
  });
});

it('[HU 13] recorta una semana que cruza de mes a ambos límites consultados', () => {
  expect(
    PeriodoDomainService.intervalo('2026-07-01', 'semana', {
      desde: '2026-06-30',
      hasta: '2026-07-02',
    }),
  ).toEqual({ desde: '2026-06-30', hasta: '2026-07-02' });
});
