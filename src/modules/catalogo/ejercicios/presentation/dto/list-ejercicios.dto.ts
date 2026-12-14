import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';
import { PaginationDto } from '../../../../../common/presentation/dto/pagination.dto.js';

export class ListEjerciciosDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Parte del nombre del ejercicio. No admite solo dígitos.',
  })
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto.' })
  @Matches(/^(?!\s*\p{Nd}+\s*$)/u, {
    message: 'El nombre no puede contener únicamente dígitos.',
  })
  nombre?: string;

  @ApiPropertyOptional({
    minimum: 1,
    description: 'Identificador de la categoría',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La categoría debe ser un número entero.' })
  @Min(1, { message: 'La categoría debe ser mayor o igual a 1.' })
  categoriaId?: number;
}
