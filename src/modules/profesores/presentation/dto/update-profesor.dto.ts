import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateProfesorDto } from './create-profesor.dto.js';

export class UpdateProfesorDto extends CreateProfesorDto {
  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-07T10:00:00-03:00',
    description:
      'Instante de ingreso. Si se omite, se conserva el valor registrado.',
  })
  declare fechaIngreso?: string;
}
