import { historialAlex } from '../../../src/seeder/data/historial-alex.js';
export { historialAlex };
export type EjercicioFixture =
  keyof (typeof historialAlex)[number]['ejercicios'];
export function seriesDelPeriodo(
  ejercicio: EjercicioFixture,
  desde = '2026-06-11',
  hasta = '2026-12-11',
) {
  return historialAlex
    .filter((s) => s.dia >= desde && s.dia <= hasta)
    .flatMap((s) =>
      s.ejercicios[ejercicio].map(([peso, cantidad], indice) => ({
        entrenamientoId: s.id,
        fecha: s.fecha,
        serieId: s.id * 10 + indice,
        peso,
        cantidad,
      })),
    );
}
