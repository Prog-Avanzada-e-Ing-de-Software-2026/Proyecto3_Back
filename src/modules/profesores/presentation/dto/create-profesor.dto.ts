import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';
import {
  EsDni,
  FORMATO_DNI,
} from '../../../../common/presentation/decorators/dni.decorator.js';
import { EsFechaCalendario } from '../../../../common/presentation/decorators/fecha-calendario.decorator.js';
import { EsFechaHoraConZona } from '../../../../common/presentation/decorators/fecha-hora-con-zona.decorator.js';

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
  @EsDni()
  numeroDocumento!: string;

  @ApiProperty({ example: '+54 9 11 1234 5678' })
  @IsString({ message: 'El número de teléfono debe ser un texto.' })
  @Matches(/\S/, { message: 'El número de teléfono es obligatorio.' })
  numeroTelefono!: string;

  @ApiProperty({ format: 'date', example: '1994-03-01' })
  @EsFechaCalendario({
    mensajeFormato: 'La fecha de nacimiento debe tener el formato YYYY-MM-DD.',
    mensajeInstante: 'La fecha de nacimiento no es válida.',
  })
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
  @EsFechaHoraConZona({
    formato: /T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/,
    mensajeFormato: 'La fecha de ingreso debe incluir hora y zona.',
    mensajeInstante: 'La fecha de ingreso no es válida.',
  })
  fechaIngreso?: string;
}
