export interface AsistenciasResult {
  fechas: Date[];
  agrupacion?: { desde: string; hasta: string; cantidad: number }[];
}
