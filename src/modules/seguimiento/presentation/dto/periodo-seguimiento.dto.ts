import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, Matches, IsDateString } from 'class-validator';
const agrupamientos = ['ninguno', 'semana', 'mes'] as const;
const formato = /^(?!0000)\d{4}-\d{2}-\d{2}$/;

export class PeriodoSeguimientoDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Primer día incluido en Argentina',
  })
  @IsOptional()
  @Matches(formato, {
    message: 'La fecha desde debe tener formato AAAA-MM-DD.',
  })
  @IsDateString(
    { strict: true },
    { message: 'La fecha desde debe ser válida.' },
  )
  fechaDesde?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description: 'Último día incluido en Argentina. Por defecto, hoy.',
  })
  @IsOptional()
  @Matches(formato, {
    message: 'La fecha hasta debe tener formato AAAA-MM-DD.',
  })
  @IsDateString(
    { strict: true },
    { message: 'La fecha hasta debe ser válida.' },
  )
  fechaHasta?: string;

  @ApiPropertyOptional({ enum: agrupamientos, default: 'ninguno' })
  @IsOptional()
  @IsIn(agrupamientos, {
    message: 'El agrupamiento debe ser ninguno, semana o mes.',
  })
  agruparPor?: (typeof agrupamientos)[number];
}
