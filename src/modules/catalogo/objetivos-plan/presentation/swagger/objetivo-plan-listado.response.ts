import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../../common/application/pagination/page.interface.js';
import type { ObjetivoPlanListadoResult } from '../../application/results/objetivo-plan-listado.result.js';

class ObjetivoPlanListadoResponse implements ObjetivoPlanListadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ type: String, nullable: true })
  descripcion!: string | null;
}

export class PageObjetivosPlanResponse implements Page<ObjetivoPlanListadoResult> {
  @ApiProperty({ type: [ObjetivoPlanListadoResponse] })
  items!: ObjetivoPlanListadoResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
