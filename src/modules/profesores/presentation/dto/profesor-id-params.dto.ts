import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class ProfesorIdParamsDto {
  @ApiProperty({ minimum: 1, maximum: 2_147_483_647 })
  @Type(() => Number)
  @IsInt({ message: 'El profesor debe ser un identificador entero.' })
  @Min(1, { message: 'El profesor debe ser mayor o igual a 1.' })
  @Max(2_147_483_647, {
    message: 'El profesor supera el identificador máximo admitido.',
  })
  id!: number;
}
