import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min, Max } from 'class-validator';

export class SeguimientoParamsDto {
  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @Type(() => Number)
  @IsInt({ message: 'El identificador del alumno debe ser un entero.' })
  @Min(1, { message: 'El identificador del alumno debe ser positivo.' })
  @Max(2147483647, {
    message: 'El identificador del alumno excede el máximo permitido.',
  })
  alumnoId!: number;
}

export class SeguimientoEjercicioParamsDto extends SeguimientoParamsDto {
  @ApiProperty({ minimum: 1, maximum: 2147483647 })
  @Type(() => Number)
  @IsInt({ message: 'El identificador del ejercicio debe ser un entero.' })
  @Min(1, { message: 'El identificador del ejercicio debe ser positivo.' })
  @Max(2147483647, {
    message: 'El identificador del ejercicio excede el máximo permitido.',
  })
  ejercicioId!: number;
}
