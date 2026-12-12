import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_DIAS_SEGUIMIENTO = 7;
export const MAX_DIAS_SEGUIMIENTO = 365;

export class SeguimientoQueryDto {
  @ApiPropertyOptional({
    default: DEFAULT_DIAS_SEGUIMIENTO,
    minimum: 1,
    maximum: MAX_DIAS_SEGUIMIENTO,
    description:
      'Cantidad de días hacia adelante para evaluar planes por terminar (1 a 365)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Los días deben ser un número entero.' })
  @Min(1, { message: 'Los días deben ser mayores o iguales a 1.' })
  @Max(MAX_DIAS_SEGUIMIENTO, {
    message: 'Los días deben ser menores o iguales a 365.',
  })
  dias: number = DEFAULT_DIAS_SEGUIMIENTO;
}
