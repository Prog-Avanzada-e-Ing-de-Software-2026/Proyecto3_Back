import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export const DEFAULT_DIAS_SEGUIMIENTO = 7;

export class SeguimientoQueryDto {
  @ApiPropertyOptional({
    default: DEFAULT_DIAS_SEGUIMIENTO,
    minimum: 1,
    description: 'Cantidad de días hacia adelante para evaluar planes por terminar',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Los días deben ser un número entero.' })
  @Min(1, { message: 'Los días deben ser mayores o iguales a 1.' })
  dias: number = DEFAULT_DIAS_SEGUIMIENTO;
}
