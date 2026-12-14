import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateDiaPlanDto {
  @ApiProperty({ type: [Number], description: 'Ejercicios de fuerza del día' })
  @IsArray({ message: 'La fuerza del día debe ser una lista de ejercicios.' })
  @ArrayNotEmpty({
    message: 'La fuerza del día debe incluir al menos un ejercicio.',
  })
  @IsInt({
    each: true,
    message: 'Cada ejercicio de fuerza debe ser un identificador entero.',
  })
  @Min(1, {
    each: true,
    message: 'Cada ejercicio de fuerza debe ser mayor o igual a 1.',
  })
  fuerza!: number[];
}

export class CreatePrescripcionSemanalDto {
  @ApiProperty({ minimum: 1 })
  @IsInt({ message: 'Las series deben ser un número entero.' })
  @Min(1, { message: 'Las series deben ser mayores o iguales a 1.' })
  series!: number;

  @ApiProperty({ minimum: 1 })
  @IsInt({ message: 'La cantidad objetivo debe ser un número entero.' })
  @Min(1, { message: 'La cantidad objetivo debe ser mayor o igual a 1.' })
  cantidadObjetivo!: number;

  @ApiProperty({ minimum: 0 })
  @IsInt({ message: 'El rir debe ser un número entero.' })
  @Min(0, { message: 'El rir debe ser mayor o igual a 0.' })
  rir!: number;

  @ApiProperty({ minimum: 0 })
  @IsInt({ message: 'El descanso debe ser un número entero.' })
  @Min(0, { message: 'El descanso debe ser mayor o igual a 0.' })
  segundosDeDescanso!: number;
}

export class CreatePlanDto {
  @ApiProperty({ example: '2026-01-05', description: 'Fecha de inicio' })
  @IsNotEmpty({ message: 'La fecha de inicio es obligatoria.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de inicio debe tener el formato YYYY-MM-DD.',
  })
  fechaDesde!: string;

  @ApiProperty({ minimum: 4, maximum: 12 })
  @IsInt({ message: 'La cantidad de semanas debe ser un número entero.' })
  @Min(4, { message: 'La cantidad de semanas debe ser mayor o igual a 4.' })
  @Max(12, { message: 'La cantidad de semanas debe ser menor o igual a 12.' })
  cantidadSemanas!: number;

  @ApiProperty({ minimum: 1 })
  @IsInt({ message: 'El alumno debe ser un número entero.' })
  @Min(1, { message: 'El alumno debe ser mayor o igual a 1.' })
  alumnoId!: number;

  @ApiProperty({ minimum: 1 })
  @IsInt({ message: 'El objetivo debe ser un número entero.' })
  @Min(1, { message: 'El objetivo debe ser mayor o igual a 1.' })
  objetivoId!: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString({ message: 'El comentario debe ser un texto.' })
  @MaxLength(1000, {
    message: 'El comentario debe tener 1000 caracteres como máximo.',
  })
  comentario?: string;

  @ApiProperty({ type: [Number] })
  @IsArray({ message: 'La movilidad debe ser una lista de ejercicios.' })
  @ArrayNotEmpty({
    message: 'La movilidad debe incluir al menos un ejercicio.',
  })
  @IsInt({
    each: true,
    message: 'Cada ejercicio de movilidad debe ser un identificador entero.',
  })
  @Min(1, {
    each: true,
    message: 'Cada ejercicio de movilidad debe ser mayor o igual a 1.',
  })
  movilidad!: number[];

  @ApiProperty({ type: [Number] })
  @IsArray({ message: 'El core debe ser una lista de ejercicios.' })
  @ArrayNotEmpty({ message: 'El core debe incluir al menos un ejercicio.' })
  @IsInt({
    each: true,
    message: 'Cada ejercicio de core debe ser un identificador entero.',
  })
  @Min(1, {
    each: true,
    message: 'Cada ejercicio de core debe ser mayor o igual a 1.',
  })
  core!: number[];

  @ApiProperty({ type: [CreateDiaPlanDto] })
  @IsArray({ message: 'Los días deben ser una lista.' })
  @ArrayNotEmpty({ message: 'El plan debe incluir al menos un día.' })
  @ValidateNested({ each: true, message: 'Cada día debe tener un formato válido.' })
  @Type(() => CreateDiaPlanDto)
  dias!: CreateDiaPlanDto[];

  @ApiProperty({ type: [CreatePrescripcionSemanalDto] })
  @IsArray({ message: 'Las prescripciones deben ser una lista.' })
  @ArrayNotEmpty({
    message: 'El plan debe incluir al menos una prescripción semanal.',
  })
  @ValidateNested({
    each: true,
    message: 'Cada prescripción debe tener un formato válido.',
  })
  @Type(() => CreatePrescripcionSemanalDto)
  prescripcionesSemanales!: CreatePrescripcionSemanalDto[];
}
