export type Agrupamiento = 'ninguno' | 'semana' | 'mes';

export interface Periodo {
  desde: string;
  hasta: string;
}

export interface FiltrosPeriodo extends Partial<Periodo> {
  agruparPor: Agrupamiento;
}
