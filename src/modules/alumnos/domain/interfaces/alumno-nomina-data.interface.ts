interface AlumnoNominaFields {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  fechaIngreso: string;
  observaciones: string | null;
  email: string;
  activo: boolean;
}

export type AlumnoNominaData = AlumnoNominaFields &
  (
    | { profesorId: number; profesorNombre: string }
    | { profesorId: null; profesorNombre: null }
  );
