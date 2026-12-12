import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

const MAX_PROFESOR_ID = 2_147_483_647;

export class AssignProfesorDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: MAX_PROFESOR_ID,
    example: 3,
  })
  @IsInt({ message: 'El profesor debe ser un identificador entero.' })
  @Min(1, { message: 'El profesor debe ser mayor o igual a 1.' })
  @Max(MAX_PROFESOR_ID, {
    message: 'El profesor supera el identificador máximo admitido.',
  })
  profesorId!: number;
}
