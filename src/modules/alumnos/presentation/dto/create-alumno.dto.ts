import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsISO8601,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

const FORMATO_DNI = /^\s*[0-9]{7,8}\s*$/;
const FORMATO_TELEFONO =
  /^\+?(?=(?:[ ()-]*[0-9]){7,15}[ ()-]*$)(?:[0-9]|\([0-9]+\))(?:[ -]*(?:[0-9]|\([0-9]+\)))*$/;
const FORMATO_INGRESO =
  /^(?<anio>\d{4})(?<separadorFecha>-?)(?<mes>\d{2})\k<separadorFecha>(?<dia>\d{2})T(?<hora>\d{2})(?<separadorHora>:?)(?<minuto>\d{2})(?:\k<separadorHora>(?<segundo>\d{2})(?<fraccion>[.,]\d+)?)?(?<zona>Z|[+-]\d{2}(?::?\d{2})?)$/i;
const INGRESO_NORMALIZADO =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const MAX_PROFESOR_ID = 2_147_483_647;

function normalizarFechaIngreso(value: unknown): unknown {
  if (typeof value !== 'string') return value;

  const partes = FORMATO_INGRESO.exec(value)?.groups;
  if (!partes) return value;

  const { anio, mes, dia, hora, minuto, segundo, fraccion, zona } = partes;
  const offset = zona.replace(':', '');
  const zonaNormalizada =
    offset.toUpperCase() === 'Z'
      ? 'Z'
      : `${offset.slice(0, 3)}:${offset.slice(3) || '00'}`;
  return `${anio}-${mes}-${dia}T${hora}:${minuto}:${segundo ?? '00'}${fraccion?.replace(',', '.') ?? ''}${zonaNormalizada}`;
}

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
  @IsString({ message: 'El número de documento debe ser un texto.' })
  @Matches(FORMATO_DNI, {
    message:
      'El DNI debe tener 7 u 8 dígitos sin puntos, guiones ni espacios entre ellos.',
  })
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
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha de nacimiento debe tener el formato YYYY-MM-DD.',
  })
  @IsISO8601(
    { strict: true },
    { message: 'La fecha de nacimiento no es válida.' },
  )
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
  @Transform(({ value }) => normalizarFechaIngreso(value))
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @Matches(INGRESO_NORMALIZADO, {
    message: 'La fecha de ingreso debe incluir fecha completa, hora y zona.',
  })
  @IsISO8601(
    { strict: true, strictSeparator: true },
    { message: 'La fecha de ingreso no es válida.' },
  )
  fechaIngreso?: string;
}
