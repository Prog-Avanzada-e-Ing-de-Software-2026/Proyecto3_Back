import { ApiProperty } from '@nestjs/swagger';
import type {
  DiaDelPlanDetalladoResult,
  EjercicioDelPlanDetalladoResult,
  PlanDetalladoResult,
  PrescripcionSemanalVigenteResult,
} from '../../application/results/plan-detallado.result.js';

class EjercicioDelPlanDetalladoResponse implements EjercicioDelPlanDetalladoResult {
  @ApiProperty()
  ejercicioId!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty()
  orden!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'URL temporal de lectura de la foto',
  })
  foto!: string | null;
}

class DiaDelPlanDetalladoResponse implements DiaDelPlanDetalladoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orden!: number;

  @ApiProperty({ type: [EjercicioDelPlanDetalladoResponse] })
  ejercicios!: EjercicioDelPlanDetalladoResponse[];
}

class PrescripcionSemanalDetalladaResponse
  implements PrescripcionSemanalVigenteResult
{
  @ApiProperty()
  nroSemana!: number;

  @ApiProperty()
  series!: number;

  @ApiProperty()
  cantidadObjetivo!: number;

  @ApiProperty({ type: Number, nullable: true })
  rir!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  segundosDeDescanso!: number | null;
}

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

export class PlanDetalladoResponse implements PlanDetalladoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  numeroPlan!: number;

  @ApiProperty({ type: String, format: 'date' })
  fechaDesde!: string;

  @ApiProperty({ type: String, format: 'date' })
  fechaHasta!: string;

  @ApiProperty({ enum: ['finalizado', 'vigente', 'futuro'] })
  situacion!: 'finalizado' | 'vigente' | 'futuro';

  @ApiProperty({ type: String, format: 'date-time' })
  fechaRegistro!: string;

  @ApiProperty({ type: String, nullable: true })
  comentario!: string | null;

  @ApiProperty({ type: AlumnoResumenResponse })
  alumno!: AlumnoResumenResponse;

  @ApiProperty({ description: 'Profesor autor del plan' })
  profesorId!: number;

  @ApiProperty({ type: ObjetivoResumenResponse })
  objetivo!: ObjetivoResumenResponse;

  @ApiProperty({ type: [EjercicioDelPlanDetalladoResponse] })
  movilidad!: EjercicioDelPlanDetalladoResponse[];

  @ApiProperty({ type: [EjercicioDelPlanDetalladoResponse] })
  core!: EjercicioDelPlanDetalladoResponse[];

  @ApiProperty({ type: [DiaDelPlanDetalladoResponse] })
  dias!: DiaDelPlanDetalladoResponse[];

  @ApiProperty({ type: [PrescripcionSemanalDetalladaResponse] })
  prescripcionesSemanales!: PrescripcionSemanalDetalladaResponse[];
}
