import type { EstadoSeguimientoDominio } from '../../domain/interfaces/clasificacion-seguimiento.interface.js';

export type EstadoSeguimiento = EstadoSeguimientoDominio;

export interface ItemAlumnoSeguimiento {
  alumno: { id: number; nombre: string };
  estado: EstadoSeguimiento;
  fechaFin: string | null;
}

export interface AlumnosSeguimientoResult {
  items: ItemAlumnoSeguimiento[];
}
