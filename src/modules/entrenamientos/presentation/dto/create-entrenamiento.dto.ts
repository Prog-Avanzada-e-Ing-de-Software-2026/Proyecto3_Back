import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class CreateSerieDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647 })
  @IsInt({ message: 'La cantidad debe ser un número entero.' })
  cantidad!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 0,
    maximum: 9999.99,
    multipleOf: 0.01,
  })
  @IsOptional()
  @IsNumber({}, { message: 'El peso debe ser un número.' })
  peso?: number | null;
}

export class CreateEjercicioRealizadoDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647 })
  @IsInt({
    message: 'El identificador del ejercicio debe ser un número entero.',
  })
  @Min(1, {
    message: 'El identificador del ejercicio debe ser mayor o igual a 1.',
  })
  @Max(2_147_483_647, {
    message:
      'El identificador del ejercicio debe ser menor o igual a 2147483647.',
  })
  ejercicioId!: number;

  @ApiProperty({ type: [CreateSerieDto], minItems: 1 })
  @IsArray({ message: 'Las series deben ser una lista.' })
  @IsObject({ each: true, message: 'Cada serie debe ser un objeto.' })
  @ValidateNested({
    each: true,
    message: 'Cada serie debe tener un formato válido.',
  })
  @Type(() => CreateSerieDto)
  series!: CreateSerieDto[];
}

export class CreateEntrenamientoDto {
  @ApiProperty({ type: [CreateEjercicioRealizadoDto], minItems: 1 })
  @IsArray({ message: 'Los ejercicios deben ser una lista.' })
  @IsObject({ each: true, message: 'Cada ejercicio debe ser un objeto.' })
  @ValidateNested({
    each: true,
    message: 'Cada ejercicio debe tener un formato válido.',
  })
  @Type(() => CreateEjercicioRealizadoDto)
  ejercicios!: CreateEjercicioRealizadoDto[];

  @ApiPropertyOptional()
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @IsString({ message: 'El comentario debe ser un texto.' })
  comentario?: string;
}
