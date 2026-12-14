import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';
import { PaginationDto } from '../../../../common/presentation/dto/pagination.dto.js';

const ESTADOS_PROFESOR = ['activo', 'baja'] as const;

export class ListProfesoresDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto.' })
  @Matches(/\S/, { message: 'El nombre no debe estar vacío.' })
  nombre?: string;

  @ApiPropertyOptional({ enum: ESTADOS_PROFESOR })
  @IsOptional()
  @IsIn(ESTADOS_PROFESOR, { message: 'El estado debe ser activo o baja.' })
  estado?: (typeof ESTADOS_PROFESOR)[number];
}
