import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../../common/presentation/dto/pagination.dto.js';

export class ListAlumnosAsignadosDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Parte del nombre del alumno' })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto.' })
  nombre?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description: 'Incluye alumnos inactivos o dados de baja',
  })
  @IsOptional()
  @IsIn(['true', 'false'], {
    message: 'incluirInactivos debe ser true o false.',
  })
  incluirInactivos?: string;
}
