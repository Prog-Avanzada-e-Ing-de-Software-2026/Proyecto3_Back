import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateDiaPlanDto, CreatePlanDto } from './create-plan.dto.js';

export class UpdateDiaPlanDto extends CreateDiaPlanDto {
  @ApiPropertyOptional({
    minimum: 1,
    description: 'Identificador del día existente; omitirlo crea uno nuevo',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El día debe ser un identificador entero.' })
  @Min(1, { message: 'El día debe ser mayor o igual a 1.' })
  id?: number;
}

/**
 * Igual que el alta, sin `alumnoId`: la HU 6 prohíbe cambiar el alumno ni el
 * número de plan. Los días aceptan un `id` opcional para conservar su identidad.
 * El `ValidationPipe` rechaza las propiedades no declaradas con `400`.
 */
export class UpdatePlanDto extends OmitType(CreatePlanDto, [
  'alumnoId',
  'dias',
] as const) {
  @ApiProperty({ type: [UpdateDiaPlanDto] })
  @IsArray({ message: 'Los días deben ser una lista.' })
  @ArrayNotEmpty({ message: 'El plan debe incluir al menos un día.' })
  @ValidateNested({
    each: true,
    message: 'Cada día debe tener un formato válido.',
  })
  @Type(() => UpdateDiaPlanDto)
  dias!: UpdateDiaPlanDto[];
}
