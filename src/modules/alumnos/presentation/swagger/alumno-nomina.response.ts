import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { AlumnoNominaResult } from '../../application/results/alumno-nomina.result.js';

class ProfesorAsignadoResponse {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;
}

class AlumnoNominaResponse implements AlumnoNominaResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty()
  numeroDocumento!: string;

  @ApiProperty()
  numeroTelefono!: string;

  @ApiProperty({ format: 'date' })
  fechaNacimiento!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  fechaIngreso!: Date;

  @ApiProperty({ type: String, nullable: true })
  observaciones!: string | null;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty()
  activo!: boolean;

  @ApiProperty({ type: ProfesorAsignadoResponse, nullable: true })
  profesorAsignado!: ProfesorAsignadoResponse | null;
}

export class PageAlumnosNominaResponse implements Page<AlumnoNominaResult> {
  @ApiProperty({ type: [AlumnoNominaResponse] })
  items!: AlumnoNominaResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
