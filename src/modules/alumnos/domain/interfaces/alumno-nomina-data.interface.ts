interface AlumnoNominaFields {
  id: number;
  nombre: string;
  numeroDocumento: string;
  numeroTelefono: string;
  fechaNacimiento: string;
  email: string;
  activo: boolean;
}

export type AlumnoNominaData = AlumnoNominaFields &
  (
    | { profesorId: number; profesorNombre: string }
    | { profesorId: null; profesorNombre: null }
  );
