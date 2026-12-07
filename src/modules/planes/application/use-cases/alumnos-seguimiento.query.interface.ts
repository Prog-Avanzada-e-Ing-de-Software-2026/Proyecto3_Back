export interface FilaAlumnoSeguimiento {
  alumnoId: number;
  alumnoNombre: string;
  fechaFinVigente: string | null;
  fechaInicioSiguientePlan: string | null;
}

export interface IAlumnosSeguimientoReader {
  buscar(profesorId: number, hoy: string): Promise<FilaAlumnoSeguimiento[]>;
}
