import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class PlanParamsDto {
  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'El plan debe ser un identificador entero.' })
  @Min(1, { message: 'El plan debe ser mayor o igual a 1.' })
  planId!: number;
}
