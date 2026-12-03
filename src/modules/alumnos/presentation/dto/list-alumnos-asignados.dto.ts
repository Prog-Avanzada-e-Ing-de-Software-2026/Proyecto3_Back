import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../../common/presentation/dto/pagination.dto.js';

export class ListAlumnosAsignadosDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Parte del nombre del alumno' })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto.' })
  nombre?: string;
}
