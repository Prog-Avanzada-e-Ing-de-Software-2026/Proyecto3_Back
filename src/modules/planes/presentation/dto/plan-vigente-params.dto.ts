import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class PlanVigenteParamsDto {
  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'El alumno debe ser un identificador entero.' })
  @Min(1, { message: 'El alumno debe ser mayor o igual a 1.' })
  alumnoId!: number;
}
