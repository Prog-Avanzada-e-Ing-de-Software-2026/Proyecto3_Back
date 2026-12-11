export interface ProfesorNominaResult {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  fechaIngreso: Date;
  email: string;
  cantidadAlumnos: number;
  estado: 'activo' | 'baja';
}
