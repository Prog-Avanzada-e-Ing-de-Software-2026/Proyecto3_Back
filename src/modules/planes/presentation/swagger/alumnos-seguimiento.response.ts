import { ApiProperty } from '@nestjs/swagger';
import type { AlumnosSeguimientoResult } from '../../application/results/alumnos-seguimiento.result.js';

class AlumnoSeguimientoResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

class ItemSeguimientoResponse {
  @ApiProperty({ type: AlumnoSeguimientoResponse })
  alumno!: AlumnoSeguimientoResponse;

  @ApiProperty({ enum: ['sin_plan', 'por_terminar'] })
  estado!: 'sin_plan' | 'por_terminar';

  @ApiProperty({ type: String, format: 'date', nullable: true })
  fechaFin!: string | null;
}

export class AlumnosSeguimientoResponse implements AlumnosSeguimientoResult {
  @ApiProperty({ type: [ItemSeguimientoResponse] })
  items!: ItemSeguimientoResponse[];
}
