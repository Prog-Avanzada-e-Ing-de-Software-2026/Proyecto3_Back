/** Los extremos son días del calendario argentino y ambos se incluyen. */
export interface ListEntrenamientosQuery {
  page: number;
  limit: number;
  desde?: string;
  hasta?: string;
}
