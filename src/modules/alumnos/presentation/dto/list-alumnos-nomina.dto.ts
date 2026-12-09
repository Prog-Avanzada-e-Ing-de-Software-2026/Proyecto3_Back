import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../../common/presentation/dto/pagination.dto.js';

export class ListAlumnosNominaDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Parte del nombre del alumno' })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto.' })
  nombre?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description:
      'Filtra alumnos activos o dados de baja. Omitir para incluir ambos.',
  })
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'activo debe ser true o false.' })
  activo?: 'true' | 'false';

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    description:
      'Filtra por presencia de un profesor asignado. Omitir para incluir ambos.',
  })
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'conProfesor debe ser true o false.' })
  conProfesor?: 'true' | 'false';
}
