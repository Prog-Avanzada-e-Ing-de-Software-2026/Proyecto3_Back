export interface AlumnoNominaResult {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  fechaIngreso: Date;
  observaciones: string | null;
  email: string;
  activo: boolean;
  profesorAsignado: { id: number; nombre: string } | null;
}
