export interface ProfesorAsignadoResult {
  id: number;
  nombre: string;
}

export interface PerfilAlumnoResult {
  id: number;
  nombre: string;
  fechaNacimiento: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaIngreso: Date;
  observaciones: string | null;
  profesorAsignado: ProfesorAsignadoResult | null;
}
