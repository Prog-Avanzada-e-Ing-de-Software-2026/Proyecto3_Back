import { historialAlex } from './historial-alex.js';

export const profesoresSeguimiento = [
  { nombre: 'Juan', documento: '99201001' },
  { nombre: 'Marcos', documento: '99201002' },
  { nombre: 'Laura', documento: '99201003' },
] as const;

type Serie = readonly [peso: number | null, cantidad: number];
export interface SesionSeguimiento {
  fecha: Date;
  ejercicios: Partial<
    Record<'Press de banca' | 'Dominadas' | 'Sentadilla', readonly Serie[]>
  >;
}
interface AlumnoSeguimiento {
  nombre: string;
  documento: string;
  profesor: string | null;
  inicios: string[];
  sesiones: readonly SesionSeguimiento[];
}
function sesion(
  dia: string,
  ejercicios: SesionSeguimiento['ejercicios'],
): SesionSeguimiento {
  return { fecha: new Date(dia + 'T18:00:00-03:00'), ejercicios };
}
export const alumnosSeguimiento: readonly AlumnoSeguimiento[] = [
  {
    nombre: 'Alex',
    documento: '99202001',
    profesor: 'Juan',
    inicios: ['2026-06-01', '2026-08-24', '2026-11-16'],
    sesiones: historialAlex,
  },
  {
    nombre: 'Pedro',
    documento: '99202002',
    profesor: 'Juan',
    inicios: ['2026-06-01', '2026-10-05'],
    sesiones: ['2026-07-05', '2026-11-15'].map((d) =>
      sesion(d, { Sentadilla: [[50, 8]] }),
    ),
  },
  {
    nombre: 'Ale',
    documento: '99202003',
    profesor: 'Marcos',
    inicios: ['2026-06-01', '2026-10-05'],
    sesiones: [
      sesion('2026-07-05', { 'Press de banca': [[150, 8]] }),
      sesion('2026-11-15', { 'Press de banca': [[160, 5]] }),
    ],
  },
  {
    nombre: 'Lucas',
    documento: '99202004',
    profesor: null,
    inicios: [],
    sesiones: [],
  },
  {
    nombre: 'Bruno',
    documento: '99202005',
    profesor: 'Laura',
    inicios: ['2026-10-05'],
    sesiones: [
      sesion('2026-11-10', {
        'Press de banca': [
          [60, 8],
          [65, 6],
        ],
      }),
      sesion('2026-12-01', {
        'Press de banca': [
          [70, 5],
          [65, 10],
        ],
      }),
    ],
  },
];
