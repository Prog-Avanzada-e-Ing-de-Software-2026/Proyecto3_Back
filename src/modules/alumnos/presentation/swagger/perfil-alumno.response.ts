import { ApiProperty } from '@nestjs/swagger';
import type {
  PerfilAlumnoResult,
  ProfesorAsignadoResult,
} from '../../application/results/perfil-alumno.result.js';

class ProfesorAsignadoResponse implements ProfesorAsignadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

export class PerfilAlumnoResponse implements PerfilAlumnoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ type: String, format: 'date' })
  fechaNacimiento!: string;

  @ApiProperty()
  numeroDocumento!: string;

  @ApiProperty()
  numeroTelefono!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  fechaIngreso!: Date;

  @ApiProperty({ type: String, nullable: true })
  observaciones!: string | null;

  @ApiProperty({ type: ProfesorAsignadoResponse, nullable: true })
  profesorAsignado!: ProfesorAsignadoResponse | null;
}
