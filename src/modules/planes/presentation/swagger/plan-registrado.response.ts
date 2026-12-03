import { ApiProperty } from '@nestjs/swagger';
import type {
  DiaDelPlanResult,
  EjercicioDelPlanResult,
  PlanRegistradoResult,
  PrescripcionSemanalResult,
} from '../../application/results/plan-registrado.result.js';

class EjercicioDelPlanResponse implements EjercicioDelPlanResult {
  @ApiProperty()
  id!: number;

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

class DiaDelPlanResponse implements DiaDelPlanResult {
  @ApiProperty()
  orden!: number;

  @ApiProperty({ type: [EjercicioDelPlanResponse] })
  fuerza!: EjercicioDelPlanResponse[];
}

class PrescripcionSemanalResponse implements PrescripcionSemanalResult {
  @ApiProperty()
  nroSemana!: number;

  @ApiProperty()
  series!: number;

  @ApiProperty()
  cantidadObjetivo!: number;

  @ApiProperty()
  rir!: number;

  @ApiProperty()
  segundosDeDescanso!: number;
}

class AlumnoResumenResponse {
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

class ObjetivoResumenResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

export class PlanRegistradoResponse implements PlanRegistradoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  numeroPlan!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  fechaRegistro!: Date;

  @ApiProperty({ type: String, format: 'date' })
  fechaDesde!: string;

  @ApiProperty({ type: String, format: 'date' })
  fechaHasta!: string;

  @ApiProperty()
  cantidadSemanas!: number;

  @ApiProperty({ type: String, nullable: true })
  comentario!: string | null;

  @ApiProperty({ type: AlumnoResumenResponse })
  alumno!: AlumnoResumenResponse;

  @ApiProperty({ type: ProfesorResumenResponse })
  profesor!: ProfesorResumenResponse;

  @ApiProperty({ type: ObjetivoResumenResponse })
  objetivo!: ObjetivoResumenResponse;

  @ApiProperty({ type: [EjercicioDelPlanResponse] })
  movilidad!: EjercicioDelPlanResponse[];

  @ApiProperty({ type: [EjercicioDelPlanResponse] })
  core!: EjercicioDelPlanResponse[];

  @ApiProperty({ type: [DiaDelPlanResponse] })
  dias!: DiaDelPlanResponse[];

  @ApiProperty({ type: [PrescripcionSemanalResponse] })
  prescripcionesSemanales!: PrescripcionSemanalResponse[];
}
