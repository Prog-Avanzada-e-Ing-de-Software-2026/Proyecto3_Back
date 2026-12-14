import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class HistorialEntrenamientosParamsDto {
  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'El identificador del alumno debe ser un entero.' })
  @Min(1, {
    message: 'El identificador del alumno debe ser mayor o igual a 1.',
  })
  alumnoId!: number;
}
