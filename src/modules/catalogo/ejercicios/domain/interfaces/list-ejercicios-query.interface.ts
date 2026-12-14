export interface ListEjerciciosQuery {
  readonly nombre?: string;
  readonly categoriaId?: number;
  readonly page: number;
  readonly limit: number;
}
