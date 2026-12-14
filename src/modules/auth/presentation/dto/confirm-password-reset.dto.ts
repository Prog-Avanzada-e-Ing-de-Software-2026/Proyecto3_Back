import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmPasswordResetDto {
  @ApiProperty({
    description: 'Token del enlace de restauración',
    writeOnly: true,
  })
  @IsString({ message: 'El token debe ser un texto.' })
  @IsNotEmpty({ message: 'El token es obligatorio.' })
  token!: string;

  @ApiProperty({
    description: 'Contraseña nueva',
    writeOnly: true,
    format: 'password',
  })
  @IsString({ message: 'La contraseña debe ser un texto.' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  newPassword!: string;
}
