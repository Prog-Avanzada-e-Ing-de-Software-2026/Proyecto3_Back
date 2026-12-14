import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { AlumnoAsignadoResult } from '../../application/results/alumno-asignado.result.js';

class AlumnoAsignadoResponse implements AlumnoAsignadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ type: String, nullable: true })
  observaciones!: string | null;

  @ApiProperty()
  activo!: boolean;
}

export class PageAlumnosAsignadosResponse implements Page<AlumnoAsignadoResult> {
  @ApiProperty({ type: [AlumnoAsignadoResponse] })
  items!: AlumnoAsignadoResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
