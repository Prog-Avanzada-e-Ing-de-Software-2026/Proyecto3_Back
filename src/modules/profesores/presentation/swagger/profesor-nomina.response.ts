import { ApiProperty } from '@nestjs/swagger';
import type { ProfesorNominaResult } from '../../application/results/profesor-nomina.result.js';

class ProfesorNominaResponse implements ProfesorNominaResult {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Ana Pérez' })
  nombre!: string;

  @ApiProperty({ example: '00123456' })
  numeroDocumento!: string;

  @ApiProperty({ example: '+54 9 11 1234 5678' })
  numeroTelefono!: string;

  @ApiProperty({ format: 'date', example: '1994-03-01' })
  fechaNacimiento!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  fechaIngreso!: Date;

  @ApiProperty({ format: 'email', example: 'profesor@gym.com' })
  email!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 2,
    description: 'Cantidad de alumnos activos asignados al profesor.',
  })
  cantidadAlumnos!: number;

  @ApiProperty({ enum: ['activo', 'baja'], example: 'activo' })
  estado!: ProfesorNominaResult['estado'];
}

export class PageProfesoresNominaResponse {
  @ApiProperty({ type: [ProfesorNominaResponse] })
  items!: ProfesorNominaResponse[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;
}
