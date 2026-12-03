export interface PlanAsociadoResult {
  id: number;
  numeroPlan: number;
}

export interface EntrenamientoResumenResult {
  id: number;
  fecha: Date;
  plan: PlanAsociadoResult;
}
