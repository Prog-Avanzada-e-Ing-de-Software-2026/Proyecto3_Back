export type EstadoSeguimiento = 'sin_plan' | 'por_terminar';

export interface ItemAlumnoSeguimiento {
  alumno: { id: number; nombre: string };
  estado: EstadoSeguimiento;
  fechaFin: string | null;
}

export interface AlumnosSeguimientoResult {
  items: ItemAlumnoSeguimiento[];
}
