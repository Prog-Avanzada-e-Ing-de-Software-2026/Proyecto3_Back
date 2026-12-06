import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { PlanListadoResult } from '../../application/results/plan-listado.result.js';

class AlumnoResumenResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

class ObjetivoResumenResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

class ProfesorResumenResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

class PlanListadoResponse implements PlanListadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  numeroPlan!: number;

  @ApiProperty({ type: ObjetivoResumenResponse })
  objetivo!: ObjetivoResumenResponse;

  @ApiProperty({ type: AlumnoResumenResponse })
  alumno!: AlumnoResumenResponse;

  @ApiProperty({ type: ProfesorResumenResponse })
  profesor!: ProfesorResumenResponse;

  @ApiProperty({ type: String, format: 'date' })
  fechaDesde!: string;

  @ApiProperty({ type: String, format: 'date' })
  fechaHasta!: string;

  @ApiProperty()
  cantidadSemanas!: number;

  @ApiProperty()
  cantidadDias!: number;

  @ApiProperty({ enum: ['finalizado', 'vigente', 'futuro'] })
  situacion!: 'finalizado' | 'vigente' | 'futuro';
}

export class PagePlanesListadosResponse implements Page<PlanListadoResult> {
  @ApiProperty({ type: [PlanListadoResponse] })
  items!: PlanListadoResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
