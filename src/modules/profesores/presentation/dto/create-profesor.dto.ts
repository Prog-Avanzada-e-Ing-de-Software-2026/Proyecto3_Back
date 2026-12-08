import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsISO8601,
  IsNotEmpty,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

const FORMATO_DNI = /^\s*[0-9]{7,8}\s*$/;

export class CreateProfesorDto {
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

  @ApiProperty({ example: '+54 9 11 1234 5678' })
  @IsString({ message: 'El número de teléfono debe ser un texto.' })
  @Matches(/\S/, { message: 'El número de teléfono es obligatorio.' })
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

  @ApiProperty({ format: 'email', example: 'profesor@gym.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @IsEmail({}, { message: 'El email no tiene un formato válido.' })
  email!: string;

  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-07T10:00:00-03:00',
    description:
      'Instante de ingreso. Si se omite, se usa el momento del alta.',
  })
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @Matches(/T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/, {
    message: 'La fecha de ingreso debe incluir hora y zona.',
  })
  @IsISO8601(
    { strict: true, strictSeparator: true },
    { message: 'La fecha de ingreso no es válida.' },
  )
  fechaIngreso?: string;
}
