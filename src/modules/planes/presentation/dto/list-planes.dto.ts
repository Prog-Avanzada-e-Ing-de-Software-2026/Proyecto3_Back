import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { PaginationDto } from '../../../../common/presentation/dto/pagination.dto.js';

export class ListPlanesDto extends PaginationDto {
  @ApiPropertyOptional({
    minimum: 1,
    description: 'Filtra el historial por alumno',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El alumno debe ser un número entero.' })
  @Min(1, { message: 'El alumno debe ser mayor o igual a 1.' })
  alumnoId?: number;
}
