import { ApiProperty } from '@nestjs/swagger';
import type { Page } from '../../../../../common/application/pagination/page.interface.js';
import type { EjercicioListadoResult } from '../../application/results/ejercicio-listado.result.js';

class EjercicioListadoResponse implements EjercicioListadoResult {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  nombre!: string;

  @ApiProperty({ type: String })
  categoria!: string;

  @ApiProperty({ type: String, nullable: true })
  material!: string | null;

  @ApiProperty({ type: String })
  unidad!: string;

  @ApiProperty({ type: String, nullable: true })
  descripcion!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'URL temporal de lectura de la foto',
  })
  foto!: string | null;
}

export class PageEjerciciosResponse implements Page<EjercicioListadoResult> {
  @ApiProperty({ type: [EjercicioListadoResponse] })
  items!: EjercicioListadoResponse[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
