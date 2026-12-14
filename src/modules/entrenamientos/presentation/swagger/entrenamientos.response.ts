import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type {
  EntrenamientoDetalleResult,
  EjercicioRealizadoResult,
  SerieRealizadaResult,
} from '../../application/results/entrenamiento-detalle.result.js';
import type {
  EntrenamientoResumenResult,
  PlanAsociadoResult,
} from '../../application/results/entrenamiento-resumen.result.js';

class PlanAsociadoResponse implements PlanAsociadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  numeroPlan!: number;
}

export class EntrenamientoResumenResponse implements EntrenamientoResumenResult {
  @ApiProperty()
  id!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  fecha!: Date;

  @ApiProperty({ type: PlanAsociadoResponse })
  plan!: PlanAsociadoResponse;
}

class SerieRealizadaResponse implements SerieRealizadaResult {
  @ApiProperty()
  cantidad!: number;

  @ApiProperty({ type: Number, nullable: true })
  peso!: number | null;
}

class EjercicioRealizadoResponse implements EjercicioRealizadoResult {
  @ApiProperty()
  nombre!: string;

  @ApiProperty()
  categoria!: string;

  @ApiProperty({ type: String, nullable: true })
  foto!: string | null;

  @ApiProperty({ type: [SerieRealizadaResponse] })
  series!: SerieRealizadaResponse[];
}

export class EntrenamientoDetalleResponse
  extends EntrenamientoResumenResponse
  implements EntrenamientoDetalleResult
{
  @ApiProperty({ type: String, nullable: true })
  comentario!: string | null;

  @ApiProperty({ type: [EjercicioRealizadoResponse] })
  ejercicios!: EjercicioRealizadoResponse[];
}

export class PageEntrenamientosResponse implements Page<EntrenamientoResumenResult> {
  @ApiProperty({ type: [EntrenamientoResumenResponse] })
  items!: EntrenamientoResumenResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

class CargaResponse {
  @ApiProperty({ type: String, format: 'date-time' })
  fecha!: Date;

  @ApiProperty({ type: [SerieRealizadaResponse] })
  series!: SerieRealizadaResponse[];
}

export class UltimaCargaResponse {
  @ApiProperty({ type: CargaResponse, nullable: true })
  ultimaCarga!: CargaResponse | null;
}
