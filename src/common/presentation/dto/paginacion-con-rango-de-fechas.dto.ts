import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, Matches } from 'class-validator';
import { PaginationDto } from './pagination.dto.js';

const FECHA_CALENDARIO = /^(?!0000)\d{4}-\d{2}-\d{2}$/;

export class PaginacionConRangoDeFechasDto extends PaginationDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Primer día incluido en Argentina',
  })
  @IsOptional()
  @Matches(FECHA_CALENDARIO, {
    message: 'La fecha desde debe tener formato AAAA-MM-DD.',
  })
  @IsDateString(
    { strict: true },
    { message: 'La fecha desde debe ser una fecha válida.' },
  )
  fechaDesde?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Último día incluido en Argentina',
  })
  @IsOptional()
  @Matches(FECHA_CALENDARIO, {
    message: 'La fecha hasta debe tener formato AAAA-MM-DD.',
  })
  @IsDateString(
    { strict: true },
    { message: 'La fecha hasta debe ser una fecha válida.' },
  )
  fechaHasta?: string;
}
