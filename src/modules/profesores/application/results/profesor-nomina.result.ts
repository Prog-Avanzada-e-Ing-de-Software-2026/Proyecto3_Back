export interface ProfesorNominaResult {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  email: string;
  cantidadAlumnos: number;
  estado: 'activo' | 'baja';
}
