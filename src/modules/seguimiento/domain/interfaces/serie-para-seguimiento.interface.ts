// Seguimiento consume estos datos sin depender del contrato de persistencia de Entrenamientos.
export interface SerieParaSeguimiento {
  entrenamientoId: number;
  serieId: number;
  fecha: Date;
  cantidad: number;
  peso: number | null;
}
