import { ApiProperty } from '@nestjs/swagger';
import type {
  DiaDelPlanVigenteResult,
  EjercicioDelPlanVigenteResult,
  PlanVigenteResult,
  PrescripcionSemanalVigenteResult,
} from '../../application/results/plan-vigente.result.js';

class EjercicioDelPlanVigenteResponse implements EjercicioDelPlanVigenteResult {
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

class DiaDelPlanVigenteResponse implements DiaDelPlanVigenteResult {
  @ApiProperty()
  orden!: number;

  @ApiProperty({ type: [EjercicioDelPlanVigenteResponse] })
  ejercicios!: EjercicioDelPlanVigenteResponse[];
}

class PrescripcionSemanalVigenteResponse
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

export class PlanVigenteResponse implements PlanVigenteResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  numeroPlan!: number;

  @ApiProperty({ type: String, format: 'date' })
  fechaDesde!: string;

  @ApiProperty({ type: String, format: 'date' })
  fechaHasta!: string;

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

  @ApiProperty({ type: [EjercicioDelPlanVigenteResponse] })
  movilidad!: EjercicioDelPlanVigenteResponse[];

  @ApiProperty({ type: [EjercicioDelPlanVigenteResponse] })
  core!: EjercicioDelPlanVigenteResponse[];

  @ApiProperty({ type: [DiaDelPlanVigenteResponse] })
  dias!: DiaDelPlanVigenteResponse[];

  @ApiProperty({ type: [PrescripcionSemanalVigenteResponse] })
  prescripcionesSemanales!: PrescripcionSemanalVigenteResponse[];
}
