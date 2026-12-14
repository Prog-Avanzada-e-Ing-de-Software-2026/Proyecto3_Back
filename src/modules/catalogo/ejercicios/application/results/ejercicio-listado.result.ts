export interface EjercicioListadoResult {
  id: number;
  nombre: string;
  categoria: string;
  material: string | null;
  unidad: string;
  descripcion: string | null;
  foto: string | null;
}
