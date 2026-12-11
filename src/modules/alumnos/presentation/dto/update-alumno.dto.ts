import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { CreateAlumnoDto } from './create-alumno.dto.js';

export class UpdateAlumnoDto extends OmitType(CreateAlumnoDto, [
  'profesorId',
] as const) {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'Observaciones del alumno. Si se omite, se conserva el valor registrado; null las elimina.',
  })
  declare observaciones?: string | null;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-07T10:00:00-03:00',
    description:
      'Instante de ingreso. Si se omite, se conserva el valor registrado.',
  })
  declare fechaIngreso?: string;
}
