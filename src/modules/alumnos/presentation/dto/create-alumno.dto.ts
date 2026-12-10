import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  EsDni,
  FORMATO_DNI,
} from '../../../../common/presentation/decorators/dni.decorator.js';
import { EsFechaCalendario } from '../../../../common/presentation/decorators/fecha-calendario.decorator.js';
import { EsFechaHoraConZona } from '../../../../common/presentation/decorators/fecha-hora-con-zona.decorator.js';
import { FORMATO_FECHA_HORA_NORMALIZADA } from '../../../../common/presentation/helpers/normalizar-fecha-hora.helper.js';

const FORMATO_TELEFONO =
  /^\+?(?=(?:[ ()-]*[0-9]){7,15}[ ()-]*$)(?:[0-9]|\([0-9]+\))(?:[ -]*(?:[0-9]|\([0-9]+\)))*$/;
const MAX_PROFESOR_ID = 2_147_483_647;

export class CreateAlumnoDto {
  @ApiProperty({ example: 'Ana Pérez' })
  @IsString({ message: 'El nombre debe ser un texto.' })
  @Matches(/\S/, { message: 'El nombre es obligatorio.' })
  nombre!: string;

  @ApiProperty({
    example: '00123456',
    pattern: FORMATO_DNI.source,
    description: 'DNI argentino de 7 u 8 dígitos sin separadores.',
  })
  @EsDni()
  numeroDocumento!: string;

  @ApiProperty({
    example: '+54 9 353 4123456',
    description: 'Teléfono local o internacional de 7 a 15 dígitos.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El número de teléfono debe ser un texto.' })
  @Matches(FORMATO_TELEFONO, {
    message:
      'El número de teléfono debe tener entre 7 y 15 dígitos y un formato válido.',
  })
  numeroTelefono!: string;

  @ApiProperty({ format: 'date', example: '1994-03-01' })
  @EsFechaCalendario({
    mensajeFormato: 'La fecha de nacimiento debe tener el formato YYYY-MM-DD.',
    mensajeInstante: 'La fecha de nacimiento no es válida.',
  })
  fechaNacimiento!: string;

  @ApiProperty({ format: 'email', example: 'alumno@gym.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @IsEmail({}, { message: 'El email no tiene un formato válido.' })
  email!: string;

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

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional({ message: 'Las observaciones son opcionales.' })
  @IsString({ message: 'Las observaciones deben ser un texto.' })
  observaciones?: string | null;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-07T10:00:00-03:00',
    description:
      'Instante de ingreso. Si se omite, se usa el momento del alta.',
  })
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @EsFechaHoraConZona({
    formato: FORMATO_FECHA_HORA_NORMALIZADA,
    mensajeFormato:
      'La fecha de ingreso debe incluir fecha completa, hora y zona.',
    mensajeInstante: 'La fecha de ingreso no es válida.',
    normalizar: true,
  })
  fechaIngreso?: string;
}
