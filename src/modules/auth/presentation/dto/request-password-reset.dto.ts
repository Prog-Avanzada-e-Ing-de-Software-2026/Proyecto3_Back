import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';

export class RequestPasswordResetDto {
  @ApiProperty({
    example: 'alumno@example.com',
    description: 'Email del usuario',
  })
  @IsNotEmpty({ message: 'El email es obligatorio.' })
  @IsEmail({}, { message: 'El email no tiene un formato válido.' })
  @MaxLength(254, { message: 'El email no debe superar los 254 caracteres.' })
  email!: string;
}
