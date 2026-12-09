export interface AlumnoNominaResult {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  email: string;
  activo: boolean;
  profesorAsignado: { id: number; nombre: string } | null;
}
